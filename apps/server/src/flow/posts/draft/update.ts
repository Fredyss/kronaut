import { defineRoute } from '@kronaut/contract';
import type { Principal } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import * as z from 'zod';
import { writePostAudit } from '../../../access/audit/write.ts';
import {
  bumpPost,
  checkVersion,
  lockCurrent,
  type PostRef,
} from '../../../access/post-access/locks.ts';
import { postUnits } from '../../../access/post-access/units.ts';
import { HttpError, type IssueDetail } from '../../../base/http/errors.ts';
import { hidesGroups } from '../../../base/http/grant-scopes.ts';
import { unprocessable } from '../../../base/http/issues.ts';
import { pathId } from '../../../base/http/params.ts';
import {
  type BoundRoute,
  bindPreparedRoute,
  type RequestContext,
} from '../../../base/http/request.ts';
import { recordPostSettlement } from '../../../identity/webhooks/events.ts';
import { postPolicy } from '../../../policy/approval-policy/policy.ts';
import { mediaOfPost } from '../../../records/original-availability/use.ts';
import { closeRequest, type VoidReason } from '../../../steps/approvals/locked.ts';
import { refuseKeyInDoubt } from '../../../steps/publish/maybe-live.ts';
import type { DraftRouteDeps, ResolvingItems } from '../deps.ts';
import { PostSchema, readPost } from '../read/dto.ts';
import { changedParts, type PostPart } from './changed-parts.ts';
import { momentsIn, takesMoments } from './cover.ts';
import {
  DestinationsInput,
  type ExistingDestination,
  type ResolvedDestination,
  removedFrom,
  replaceDestinations,
  resolveDestinations,
} from './destinations.ts';
import { ItemsInput, insertItems, type ResolvedItem, resolveItems } from './items.ts';
import {
  hasVariants,
  insertVariants,
  place,
  pruneVariants,
  resolveVariants,
  resolvingContent,
  VariantsInput,
} from './variants.ts';

const EDITABLE_STATES: ReadonlySet<string> = new Set(['draft', 'canceled']);

const postUpdateRoute = defineRoute({
  id: 'posts.update',
  method: 'PATCH',
  path: '/v1/workspaces/:workspaceId/posts/:postId',
  auth: ['session', 'grant'],
  action: 'posts:draft',
  params: z.object({ workspaceId: z.string(), postId: z.string() }),
  body: z.object({
    expectedVersion: z.number().int().positive(),
    title: z.string().max(200).nullable().optional(),
    items: ItemsInput.optional(),
    variants: VariantsInput.optional(),
    destinations: DestinationsInput.optional(),
  }),
  response: PostSchema,
  idempotency: true,
  summary: 'Edit a draft post',
  description:
    'Each field given replaces that part whole; variants and destinations replace together. Every destination must be a draft or canceled. Removing every destination of a post that sits in a review link that is neither revoked nor expired is refused with in_review_link; revoke the link first. A sourceGroupId the channel already has on this post is kept unchecked, even when the post type changes; a new one is checked as on create, and leaving it out clears it. A key without groups:read has every sourceGroupId ignored, unchecked: each destination keeps the one it stores, and a new destination gets none. For a key or agent, removing one that may already be live is 403 forbidden.',
  tags: ['posts'],
});

type UpdateBody = z.output<typeof postUpdateRoute.body>;

interface Change {
  readonly principal: Principal | null;
  readonly body: UpdateBody;
  readonly items: readonly ResolvedItem[] | undefined;
  readonly variants: readonly (readonly ResolvedItem[])[];
  readonly existing: readonly ExistingDestination[];
  readonly resolved: { readonly destinations: readonly ResolvedDestination[] } | undefined;
}

async function defaultVariant(trx: TenantDb, workspaceId: string, postId: string) {
  const { id } = await trx
    .selectFrom('post_variants')
    .select('id')
    .where('workspace_id', '=', workspaceId)
    .where('post_id', '=', postId)
    .where('is_default', '=', true)
    .executeTakeFirstOrThrow();
  return id;
}

async function editableDestinations(
  trx: TenantDb,
  workspaceId: string,
  postId: string,
): Promise<ExistingDestination[]> {
  const existing = await trx
    .selectFrom('post_destinations')
    .select(['id', 'social_account_id', 'publish_type', 'state', 'frozen_post_version'])
    .where('workspace_id', '=', workspaceId)
    .where('post_id', '=', postId)
    .execute();
  if (existing.some((d) => !EDITABLE_STATES.has(d.state))) {
    throw new HttpError('not_editable', 'Unschedule the post before editing it.');
  }
  return existing;
}

function voidReason(body: UpdateBody, hadVariants: boolean): VoidReason | null {
  if (body.items !== undefined || body.variants !== undefined) return 'content_changed';
  if (body.destinations !== undefined)
    return hadVariants ? 'content_changed' : 'destinations_changed';
  return null;
}

interface Edited {
  readonly version: number;
  readonly voided: { readonly requestId: string; readonly reason: VoidReason } | undefined;
}

async function voidRequest(
  trx: TenantDb,
  { workspaceId, postId }: PostRef,
  reason: VoidReason | null,
): Promise<Edited['voided']> {
  if (reason === null) return undefined;
  const requestId = await closeRequest(trx, workspaceId, { postId }, { state: 'voided', reason });
  return requestId === undefined ? undefined : { requestId, reason };
}

async function auditEdit(
  trx: TenantDb,
  ctx: RequestContext,
  post: PostRef,
  { fields, version, voided }: Edited & { readonly fields: readonly PostPart[] },
): Promise<void> {
  await writePostAudit(trx, {
    ctx,
    post,
    action: 'post.updated',
    postVersion: version,
    policy: await postPolicy(trx, post.workspaceId, post.postId),
    approvalRequestId: voided?.requestId,
    args: {
      fields,
      ...(voided === undefined ? {} : { void_reason: voided.reason }),
    },
  });
}

async function applyChange(
  trx: TenantDb,
  post: PostRef,
  { principal, body, items, variants, existing, resolved }: Change,
): Promise<Edited> {
  const { workspaceId, postId } = post;
  const variantId = await defaultVariant(trx, workspaceId, postId);
  const hadVariants = await hasVariants(trx, post);
  if (items !== undefined) {
    await trx
      .deleteFrom('variant_items')
      .where('workspace_id', '=', workspaceId)
      .where('variant_id', '=', variantId)
      .execute();
    await insertItems(trx, { ...post, variantId }, items);
  }
  if (resolved !== undefined) {
    const variantIds = await insertVariants(trx, post, variants);
    const placed = place(resolved.destinations, variantId, variantIds);
    await refuseKeyInDoubt(trx, workspaceId, principal, removedFrom(existing, placed));
    await replaceDestinations(trx, post, existing, placed);
    await pruneVariants(trx, post);
  }
  const version = await bumpPost(
    trx,
    workspaceId,
    postId,
    body.title === undefined ? {} : { title: body.title?.normalize('NFC') ?? null },
  );
  const voided = await voidRequest(trx, post, voidReason(body, hadVariants));
  await recordPostSettlement(trx, workspaceId, postId);
  return { version, voided };
}

async function variantsOf(
  resolving: ResolvingItems,
  body: UpdateBody,
): Promise<(readonly ResolvedItem[])[]> {
  if (body.destinations !== undefined) {
    return await resolveVariants(resolving, body.variants ?? [], body.destinations);
  }
  if (body.variants !== undefined) {
    resolving.details.push({ path: 'body.variants', code: 'variants_need_destinations' });
  }
  return [];
}

export function updateRoutes(deps: DraftRouteDeps): BoundRoute[] {
  return [
    bindPreparedRoute(
      postUpdateRoute,
      async ({ params, body }, ctx) => {
        const workspaceId = pathId('workspace', params.workspaceId);
        const postId = pathId('post', params.postId);
        const stills = await deps.stills.take(ctx, workspaceId, momentsIn(body));
        return async () => {
          const post = await ctx.tenant(async (trx) => {
            const locked = await lockCurrent(trx, workspaceId, postId);
            const details: IssueDetail[] = [];
            const resolving = { trx, workspaceId, details, stills };
            const resolved =
              body.destinations === undefined
                ? undefined
                : await resolveDestinations(resolving, deps.providers, body.destinations, {
                    postId,
                    ignore: hidesGroups(ctx.principal),
                  });
            const units = [
              ...(await postUnits(trx, workspaceId, locked)),
              ...(resolved?.units ?? []),
            ];
            ctx.authorize('posts:draft', { workspaceId, postId, units });
            checkVersion(locked, body.expectedVersion);
            const existing = await editableDestinations(trx, workspaceId, postId);
            const had = await mediaOfPost(trx, { workspaceId, postId });
            const content = await resolvingContent(resolving, body, had);
            const items =
              body.items === undefined
                ? undefined
                : await resolveItems(content, body.items, 'body.items');
            const variants = await variantsOf(content, body);
            if (items === null || details.length > 0) throw unprocessable(details);

            const change = { principal: ctx.principal, body, items, variants, existing, resolved };
            const target = { workspaceId, postId };
            const before = await readPost(trx, workspaceId, postId, ctx.principal);
            const edited = await applyChange(trx, target, change);
            const after = await readPost(trx, workspaceId, postId, ctx.principal);
            await auditEdit(trx, ctx, target, { ...edited, fields: changedParts(before, after) });
            return after;
          });
          return { body: post };
        };
      },
      takesMoments,
    ),
  ];
}

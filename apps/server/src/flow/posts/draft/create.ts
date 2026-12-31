import { defineRoute } from '@kronaut/contract';
import type { Principal, ScopeUnit } from '@kronaut/core';
import type { DB, TenantDb } from '@kronaut/db';
import type { Insertable } from 'kysely';
import * as z from 'zod';
import { recomputePostBrand } from '../../../access/channels/post-brand.ts';
import { HttpError, type IssueDetail } from '../../../base/http/errors.ts';
import { hidesGroups } from '../../../base/http/grant-scopes.ts';
import { unprocessable } from '../../../base/http/issues.ts';
import { pathId } from '../../../base/http/params.ts';
import { type BoundRoute, bindPreparedRoute } from '../../../base/http/request.ts';
import type { ProviderRegistry } from '../../../base/providers/providers.ts';
import type { DraftRouteDeps, TakenStills } from '../deps.ts';
import { PostSchema, readPost } from '../read/dto.ts';
import { momentsIn, takesMoments } from './cover.ts';
import { DestinationsInput, insertDestinations, resolveDestinations } from './destinations.ts';
import { ItemsInput, resolveItems } from './items.ts';
import {
  insertVariant,
  insertVariants,
  place,
  resolveVariants,
  resolvingContent,
  VariantsInput,
} from './variants.ts';

const postCreateRoute = defineRoute({
  id: 'posts.create',
  method: 'POST',
  path: '/v1/workspaces/:workspaceId/posts',
  auth: ['session', 'grant'],
  action: 'posts:draft',
  params: z.object({ workspaceId: z.string() }),
  body: z.object({
    title: z.string().max(200).optional(),
    items: ItemsInput,
    variants: VariantsInput.optional(),
    destinations: DestinationsInput.optional(),
  }),
  response: PostSchema,
  status: 201,
  idempotency: true,
  summary: 'Create a draft post',
  description:
    'A destination with sourceGroupId was picked through that group: it must exist (422 not_found) and the channel must be in it (422 not_in_group). A key without groups:read has every sourceGroupId ignored and stored as null, unchecked.',
  tags: ['posts'],
});

type CreateBody = z.output<typeof postCreateRoute.body>;
type PostColumns = Omit<Insertable<DB['posts']>, 'workspace_id' | 'title'>;

export interface DraftSpec {
  readonly workspaceId: string;
  readonly body: CreateBody;
  readonly columns: PostColumns;
  readonly ignoreGroupPicks: boolean;
  readonly stills?: TakenStills;
  readonly copiedMedia?: ReadonlySet<string>;
  authorize(units: readonly ScopeUnit[]): void;
}

export function authorOf(principal: Principal | null) {
  if (principal?.kind === 'user') {
    return { origin: 'ui', created_by_user_id: principal.userId, created_by_grant_id: null };
  }
  if (principal?.kind === 'grant') {
    return { origin: 'api', created_by_user_id: null, created_by_grant_id: principal.grantId };
  }
  throw new HttpError('internal', 'No author is bound to this request.');
}

export async function insertDraft(
  trx: TenantDb,
  providers: ProviderRegistry,
  spec: DraftSpec,
): Promise<string> {
  const { workspaceId, body } = spec;
  const details: IssueDetail[] = [];
  const resolving = { trx, workspaceId, details, stills: spec.stills };
  const listed = body.destinations ?? [];
  const { destinations, units } = await resolveDestinations(resolving, providers, listed, {
    ignore: spec.ignoreGroupPicks,
  });
  spec.authorize(units);
  const content = await resolvingContent(resolving, body, spec.copiedMedia ?? new Set());
  const items = await resolveItems(content, body.items, 'body.items');
  const variants = await resolveVariants(content, body.variants ?? [], listed);
  if (items === null || details.length > 0) throw unprocessable(details);
  const { id: postId } = await trx
    .insertInto('posts')
    .values({
      workspace_id: workspaceId,
      title: body.title?.normalize('NFC') ?? null,
      ...spec.columns,
    })
    .returning('id')
    .executeTakeFirstOrThrow();
  const ref = { workspaceId, postId };
  const defaultId = await insertVariant(trx, ref, true, items);
  const variantIds = await insertVariants(trx, ref, variants);
  await insertDestinations(trx, ref, place(destinations, defaultId, variantIds));
  await recomputePostBrand(trx, workspaceId, [postId]);
  return postId;
}

export function createRoutes(deps: DraftRouteDeps): BoundRoute[] {
  return [
    bindPreparedRoute(
      postCreateRoute,
      async ({ params, body }, ctx) => {
        const workspaceId = pathId('workspace', params.workspaceId);
        const author = authorOf(ctx.principal);
        const stills = await deps.stills.take(ctx, workspaceId, momentsIn(body));
        return async () => {
          const post = await ctx.tenant(async (trx) => {
            const postId = await insertDraft(trx, deps.providers, {
              workspaceId,
              body,
              columns: { schedule_mode: 'unscheduled', ...author },
              ignoreGroupPicks: hidesGroups(ctx.principal),
              stills,
              authorize: (units) => ctx.authorize('posts:draft', { workspaceId, units }),
            });
            return await readPost(trx, workspaceId, postId, ctx.principal);
          });
          return { status: 201, body: post };
        };
      },
      takesMoments,
    ),
  ];
}

import type { DocJson } from '@kronaut/compose';
import { defineRoute } from '@kronaut/contract';
import { type AccessScope, encodePublicId } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import * as z from 'zod';
import {
  brandFilter,
  excerptOf,
  groupFilter,
  loadMains,
  onBrand,
  onGroup,
  visibleIn,
} from '../../access/post-access/reads.ts';
import { denyError } from '../../base/http/errors.ts';
import { hidesGroups } from '../../base/http/grant-scopes.ts';
import { issueDetails } from '../../base/http/input.ts';
import { invalid } from '../../base/http/issues.ts';
import { pathId } from '../../base/http/params.ts';
import { type BoundRoute, bindRoute } from '../../base/http/request.ts';
import { iso } from '../../base/http/time.ts';
import { NEEDS_ACTION } from './locked.ts';

const DEFAULT_LIMIT = 100;
const MAX_LIMIT = 200;
const Instant = z.iso.datetime();

const NeedsActionItemSchema = z.object({
  destinationId: z.string(),
  version: z.number().int().positive(),
  state: z.enum(NEEDS_ACTION),
  reason: z.string().nullable(),
  postId: z.string(),
  postVersion: z.number().int().positive(),
  excerpt: z.string(),
  accountId: z.string(),
  provider: z.string(),
  accountLabel: z.string(),
  accountHandle: z.string().nullable(),
  publishType: z.string(),
  deliveryMode: z.enum(['auto', 'reminder']),
  scheduledAt: Instant.nullable(),
  remoteUrl: z.string().nullable(),
  updatedAt: Instant,
  standingApprovalId: z.string().nullable(),
});

const NeedsActionSchema = z.object({
  items: z.array(NeedsActionItemSchema),
  total: z.number().int().nonnegative(),
  truncated: z.boolean(),
});

type NeedsActionDto = z.output<typeof NeedsActionSchema>;

const needsActionRoute = defineRoute({
  id: 'destinations.needs_action',
  method: 'GET',
  path: '/v1/workspaces/:workspaceId/needs-action',
  auth: ['session', 'grant'],
  action: 'posts:read',
  params: z.object({ workspaceId: z.string() }),
  query: z.object({
    limit: z.string().optional(),
    brand: z.string().optional(),
    group: z.string().optional(),
  }),
  response: NeedsActionSchema,
  summary: 'List destinations that need action',
  description: `The unconfirmed, failed, blocked and awaiting-manual destinations of the posts the caller can see, newest first (limit 1–${MAX_LIMIT}, default ${DEFAULT_LIMIT}). With brand, only the destinations of posts with a destination on a channel of that brand, or with none on a channel without a brand; an unknown brand gives an empty list. With group, only the destinations of posts with a non-canceled destination on a channel in that group; an unknown group gives an empty list, and a key without groups:read gets 403. Both filters combine.`,
  tags: ['destinations'],
});

const LimitQuery = z.strictObject({
  limit: z
    .string()
    .regex(/^[0-9]{1,3}$/)
    .transform(Number)
    .pipe(z.number().int().min(1).max(MAX_LIMIT))
    .optional(),
});

interface AttentionView {
  readonly scope: AccessScope | null;
  readonly brand?: { readonly brandId: string | null } | undefined;
  readonly group?: { readonly groupId: string } | undefined;
}

function limitOf(query: z.output<typeof needsActionRoute.query>): number {
  const parsed = LimitQuery.safeParse(query.limit === undefined ? {} : { limit: query.limit });
  if (!parsed.success) throw invalid(issueDetails('query', parsed.error));
  return parsed.data.limit ?? DEFAULT_LIMIT;
}

// Literal states, so the planner can match the partial index ix_dest_attention.
const ATTENTION = sql<boolean>`d.state IN (${sql.join(NEEDS_ACTION.map((state) => sql.lit(state)))})`;

export function attentionQuery(
  trx: TenantDb,
  workspaceId: string,
  { scope, brand, group }: AttentionView,
) {
  let query = trx
    .selectFrom('post_destinations as d')
    .innerJoin('posts as p', (join) =>
      join.onRef('p.workspace_id', '=', 'd.workspace_id').onRef('p.id', '=', 'd.post_id'),
    )
    .where('d.workspace_id', '=', workspaceId)
    .where(ATTENTION)
    .where('p.deleted_at', 'is', null);
  if (brand !== undefined) query = query.where(onBrand(brand.brandId));
  if (group !== undefined) query = query.where(onGroup(group.groupId));
  return scope === null ? query : query.where(visibleIn(scope));
}

async function loadAttention(
  trx: TenantDb,
  workspaceId: string,
  view: AttentionView,
  limit: number,
) {
  return await attentionQuery(trx, workspaceId, view)
    .innerJoin('social_accounts as a', (join) =>
      join.onRef('a.workspace_id', '=', 'd.workspace_id').onRef('a.id', '=', 'd.social_account_id'),
    )
    .select([
      'd.id',
      'd.version',
      'd.state',
      'd.state_reason',
      'd.post_id',
      'p.version as post_version',
      'd.social_account_id',
      'd.provider',
      'd.account_label',
      'a.handle',
      'd.publish_type',
      'd.delivery_mode',
      'd.scheduled_at',
      'd.remote_url',
      'd.updated_at',
      'd.standing_approval_id',
    ])
    .orderBy('d.updated_at', 'desc')
    .orderBy('d.id', 'desc')
    .limit(limit)
    .execute();
}

async function listNeedsAction(
  trx: TenantDb,
  workspaceId: string,
  view: AttentionView,
  limit: number,
): Promise<NeedsActionDto> {
  const rows = await loadAttention(trx, workspaceId, view, limit);
  const { total } = await attentionQuery(trx, workspaceId, view)
    .select((eb) => eb.fn.countAll<string>().as('total'))
    .executeTakeFirstOrThrow();
  const postIds = [...new Set(rows.map((row) => row.post_id))];
  const mains = postIds.length === 0 ? [] : await loadMains(trx, workspaceId, postIds);
  const mainOf = new Map(mains.map((main) => [main.post_id, main]));
  const items = rows.map((row) => {
    const main = mainOf.get(row.post_id);
    return NeedsActionItemSchema.parse({
      destinationId: encodePublicId('destination', row.id),
      version: row.version,
      state: row.state,
      reason: row.state_reason,
      postId: encodePublicId('post', row.post_id),
      postVersion: row.post_version,
      excerpt: main === undefined ? '' : excerptOf(main.doc as unknown as DocJson),
      accountId: encodePublicId('socialAccount', row.social_account_id),
      provider: row.provider,
      accountLabel: row.account_label,
      accountHandle: row.handle,
      publishType: row.publish_type,
      deliveryMode: row.delivery_mode,
      scheduledAt: iso(row.scheduled_at),
      remoteUrl: row.remote_url,
      updatedAt: iso(row.updated_at),
      standingApprovalId:
        row.standing_approval_id === null
          ? null
          : encodePublicId('standingApproval', row.standing_approval_id),
    });
  });
  return { items, total: Number(total), truncated: Number(total) > items.length };
}

export function needsActionRoutes(): BoundRoute[] {
  return [
    bindRoute(needsActionRoute, async ({ params, query }, ctx) => {
      const workspaceId = pathId('workspace', params.workspaceId);
      const decision = ctx.authorize('posts:read', { workspaceId });
      const scope = decision.kind === 'allow_scoped' ? decision.scope : null;
      const limit = limitOf(query);
      const brand = brandFilter(query.brand);
      if (query.group !== undefined && hidesGroups(ctx.principal)) throw denyError('scope_missing');
      const group = groupFilter(query.group);
      if (brand === 'unknown' || group === 'unknown') {
        return { body: { items: [], total: 0, truncated: false } };
      }
      const view = { scope, brand, group };
      const body = await ctx.tenant((trx) => listNeedsAction(trx, workspaceId, view, limit));
      return { body };
    }),
  ];
}

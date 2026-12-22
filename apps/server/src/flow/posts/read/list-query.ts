import type { AccessScope } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import { onBrand, onGroup, visibleIn } from '../../../access/post-access/reads.ts';
import type { ListFilter, RangeFilter } from './list-filter.ts';

export const RANGE_MAX_POSTS = 500;

const POST_COLUMNS = [
  'p.id',
  'p.version',
  'p.title',
  'p.schedule_mode',
  'p.schedule_local',
  'p.schedule_tz',
  'p.publish_summary',
  'p.updated_at',
] as const;

interface PostQuery {
  readonly workspaceId: string;
  readonly scope: AccessScope | null;
  readonly tagId: string | undefined;
  readonly brand: { readonly brandId: string | null } | undefined;
  readonly group: { readonly groupId: string } | undefined;
}

function matching(trx: TenantDb, { workspaceId, scope, tagId, brand, group }: PostQuery) {
  let query = trx
    .selectFrom('posts as p')
    .select(POST_COLUMNS)
    .where('p.workspace_id', '=', workspaceId)
    .where('p.deleted_at', 'is', null);
  if (scope !== null) query = query.where(visibleIn(scope));
  if (brand !== undefined) query = query.where(onBrand(brand.brandId));
  if (group !== undefined) query = query.where(onGroup(group.groupId));
  if (tagId === undefined) return query;
  return query.where((eb) =>
    eb.exists(
      eb
        .selectFrom('post_tags as t')
        .select('t.tag_id')
        .whereRef('t.workspace_id', '=', 'p.workspace_id')
        .whereRef('t.post_id', '=', 'p.id')
        .where('t.tag_id', '=', tagId),
    ),
  );
}

type Matching = ReturnType<typeof matching>;

const NOTHING_SCHEDULED = sql<boolean>`NOT EXISTS (SELECT 1 FROM post_destinations s
  WHERE s.workspace_id = p.workspace_id AND s.post_id = p.id AND s.scheduled_at IS NOT NULL)`;

async function scheduledIn(query: Matching, { from, to }: RangeFilter, limit: number) {
  return await query
    .innerJoin('post_destinations as d', (join) =>
      join.onRef('d.workspace_id', '=', 'p.workspace_id').onRef('d.post_id', '=', 'p.id'),
    )
    .select((eb) => eb.fn.min('d.scheduled_at').as('first_at'))
    .where('d.scheduled_at', '>=', from)
    .where('d.scheduled_at', '<', to)
    .groupBy(['p.workspace_id', 'p.id'])
    .orderBy('first_at')
    .orderBy('p.id')
    .limit(limit)
    .execute();
}

async function waitingIn(query: Matching, { from, to }: RangeFilter, limit: number) {
  const asked = sql<Date>`(rd.shown_local AT TIME ZONE rd.shown_tz)`;
  return await query
    .innerJoin('approval_requests as r', (join) =>
      join.onRef('r.workspace_id', '=', 'p.workspace_id').onRef('r.post_id', '=', 'p.id'),
    )
    .innerJoin('approval_request_destinations as rd', (join) =>
      join.onRef('rd.workspace_id', '=', 'r.workspace_id').onRef('rd.request_id', '=', 'r.id'),
    )
    .select(sql<Date>`min${asked}`.as('first_at'))
    .where('r.state', '=', 'open')
    .where('rd.schedule_bound', '=', true)
    .where(asked, '>=', from)
    .where(asked, '<', to)
    .where(NOTHING_SCHEDULED)
    .groupBy(['p.workspace_id', 'p.id'])
    .orderBy('first_at')
    .orderBy('p.id')
    .limit(limit)
    .execute();
}

async function unscheduled(query: Matching, limit: number) {
  return await query
    .where(NOTHING_SCHEDULED)
    .orderBy('p.updated_at', 'desc')
    .orderBy('p.id', 'desc')
    .limit(limit)
    .execute();
}

async function inRange(trx: TenantDb, posts: PostQuery, filter: RangeFilter) {
  const limit = RANGE_MAX_POSTS + 1;
  const scheduled = await scheduledIn(matching(trx, posts), filter, limit);
  if (!filter.waiting) return scheduled;
  const waiting = await waitingIn(matching(trx, posts), filter, limit);
  const at = (row: { readonly first_at: Date | null }) => row.first_at?.getTime() ?? 0;
  return [...scheduled, ...waiting].sort((a, b) => at(a) - at(b));
}

export async function loadPosts(trx: TenantDb, posts: PostQuery, filter: ListFilter) {
  if (filter.kind === 'range') {
    return { rows: await inRange(trx, posts, filter), max: RANGE_MAX_POSTS };
  }
  return { rows: await unscheduled(matching(trx, posts), filter.limit + 1), max: filter.limit };
}

export type PostRow = Awaited<ReturnType<typeof loadPosts>>['rows'][number];

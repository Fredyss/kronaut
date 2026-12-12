import type { ScopeUnit } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { scopeUnit } from '../../access/post-access/units.ts';

export async function postsUnits(
  trx: TenantDb,
  workspaceId: string,
  postIds: readonly string[],
): Promise<ScopeUnit[]> {
  if (postIds.length === 0) return [];
  const accounts = await trx
    .selectFrom('post_destinations as d')
    .innerJoin('social_accounts as a', (join) =>
      join.onRef('a.workspace_id', '=', 'd.workspace_id').onRef('a.id', '=', 'd.social_account_id'),
    )
    .select(['a.id', 'a.brand_id', 'a.location_id'])
    .distinct()
    .where('d.workspace_id', '=', workspaceId)
    .where('d.post_id', 'in', postIds)
    .execute();
  return accounts.map((a) => scopeUnit(a.id, a.brand_id, a.location_id));
}

export async function linkPostIds(
  trx: TenantDb,
  workspaceId: string,
  linkId: string,
): Promise<string[]> {
  const rows = await trx
    .selectFrom('review_link_posts')
    .select('post_id')
    .where('workspace_id', '=', workspaceId)
    .where('review_link_id', '=', linkId)
    .execute();
  return rows.map((r) => r.post_id);
}

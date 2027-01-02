import type { TenantDb } from '@kronaut/db';
import { type RawBuilder, sql } from 'kysely';

interface StoredPost {
  readonly workspaceId: string;
  readonly postId: string;
}

// The covers of its videos too.
export async function mediaOfPost(
  trx: TenantDb,
  { workspaceId, postId }: StoredPost,
): Promise<ReadonlySet<string>> {
  const rows = await trx
    .selectFrom('item_media as m')
    .innerJoin('variant_items as i', (join) =>
      join.onRef('i.workspace_id', '=', 'm.workspace_id').onRef('i.id', '=', 'm.item_id'),
    )
    .select(['m.media_asset_id', 'm.cover_asset_id'])
    .where('i.workspace_id', '=', workspaceId)
    .where('i.post_id', '=', postId)
    .execute();
  return new Set(rows.flatMap((row) => [row.media_asset_id, row.cover_asset_id ?? []].flat()));
}

export function postsUsing(workspaceId: RawBuilder<unknown>, mediaId: RawBuilder<unknown>) {
  return sql<{ post_id: string }>`
    SELECT i.post_id FROM item_media im
      JOIN variant_items i ON i.workspace_id = im.workspace_id AND i.id = im.item_id
      JOIN posts p ON p.workspace_id = i.workspace_id AND p.id = i.post_id AND p.deleted_at IS NULL
     WHERE im.workspace_id = ${workspaceId}
       AND (im.media_asset_id = ${mediaId} OR im.cover_asset_id = ${mediaId})
    UNION
    SELECT d.post_id FROM destination_media dm
      JOIN post_destinations d ON d.workspace_id = dm.workspace_id AND d.id = dm.destination_id
      JOIN posts p ON p.workspace_id = d.workspace_id AND p.id = d.post_id AND p.deleted_at IS NULL
     WHERE dm.workspace_id = ${workspaceId} AND dm.media_asset_id = ${mediaId}`;
}

export function usedByPost(workspaceId: string, mediaId: string) {
  return sql<boolean>`EXISTS (${postsUsing(sql.val(workspaceId), sql.val(mediaId))})`;
}

// Counts deleted posts too: until one is erased, its rows still point at the asset.
export function referenced(workspaceId: string, mediaId: string) {
  return sql<boolean>`(
    EXISTS (SELECT 1 FROM item_media WHERE workspace_id = ${workspaceId}
             AND (media_asset_id = ${mediaId} OR cover_asset_id = ${mediaId}))
    OR EXISTS (SELECT 1 FROM destination_media WHERE workspace_id = ${workspaceId} AND media_asset_id = ${mediaId}))`;
}

// Asks the frozen revision of a destination, aliased `d`, for the medium: its text can differ from the
// other channels' texts, and nothing fills destination_media.
export function frozenWith(mediaId: string) {
  return sql<boolean>`EXISTS (
    SELECT 1 FROM post_revisions r
      CROSS JOIN jsonb_array_elements(r.snapshot->'destinations') e
      CROSS JOIN jsonb_array_elements(r.snapshot->'variants') v
     WHERE r.workspace_id = d.workspace_id AND r.post_id = d.post_id
       AND r.post_version = d.frozen_post_version
       AND e->>'socialAccountId' = d.social_account_id::text
       AND e->>'publishType' = d.publish_type
       AND v->>'id' = e->>'variantId'
       AND jsonb_path_exists(v, '$.items[*].media[*] ? (@.assetId == $id || @.cover.assetId == $id)',
                             jsonb_build_object('id', ${mediaId}::text)))`;
}

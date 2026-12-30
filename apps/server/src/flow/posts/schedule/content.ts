import type { TenantDb } from '@kronaut/db';
import type { PostRef } from '../../../access/post-access/locks.ts';

async function loadMedia(trx: TenantDb, workspaceId: string, itemIds: readonly string[]) {
  return await trx
    .selectFrom('item_media as m')
    .innerJoin('media_assets as a', (join) =>
      join.onRef('a.workspace_id', '=', 'm.workspace_id').onRef('a.id', '=', 'm.media_asset_id'),
    )
    .leftJoin('media_assets as c', (join) =>
      join.onRef('c.workspace_id', '=', 'm.workspace_id').onRef('c.id', '=', 'm.cover_asset_id'),
    )
    .leftJoin('media_stills as s', (join) =>
      join
        .onRef('s.workspace_id', '=', 'm.workspace_id')
        .onRef('s.image_id', '=', 'm.cover_asset_id')
        .onRef('s.video_id', '=', 'm.media_asset_id'),
    )
    .select([
      'c.id as cover_id',
      'c.sha256 as cover_sha256',
      'c.mime as cover_mime',
      'c.bytes as cover_bytes',
      'c.ai_generated as cover_ai',
      's.at_ms as cover_at_ms',
    ])
    .select([
      'm.item_id',
      'm.alt_text',
      'm.transform',
      'a.id',
      'a.kind',
      'a.sha256',
      'a.mime',
      'a.bytes',
      'a.width',
      'a.height',
      'a.duration_ms',
      'a.ai_generated',
    ])
    .where('m.workspace_id', '=', workspaceId)
    .where('m.item_id', 'in', itemIds)
    .orderBy('m.position')
    .execute();
}

export async function loadContent(trx: TenantDb, input: PostRef) {
  const { workspaceId, postId } = input;
  const variants = await trx
    .selectFrom('post_variants')
    .select(['id', 'is_default', 'content_language'])
    .where('workspace_id', '=', workspaceId)
    .where('post_id', '=', postId)
    .execute();
  const items = await trx
    .selectFrom('variant_items')
    .select(['id', 'variant_id', 'position', 'role', 'doc', 'doc_schema_v', 'delay_minutes'])
    .where('workspace_id', '=', workspaceId)
    .where('post_id', '=', postId)
    .orderBy('position')
    .execute();
  const ids = items.map((item) => item.id);
  const media = ids.length === 0 ? [] : await loadMedia(trx, workspaceId, ids);
  return { variants, items, media };
}

type MediaRow = Awaited<ReturnType<typeof loadContent>>['media'][number];

function coverSnapshot(row: MediaRow) {
  if (row.cover_id === null) return {};
  if (row.cover_sha256 === null || row.cover_mime === null || row.cover_bytes === null) {
    throw new Error(`cover ${row.cover_id} is attached but not ready`);
  }
  return {
    cover: {
      assetId: row.cover_id,
      sha256: row.cover_sha256.toString('hex'),
      mime: row.cover_mime,
      bytes: Number(row.cover_bytes),
      aiGenerated: row.cover_ai === true,
      ...(row.cover_at_ms === null ? {} : { atMs: row.cover_at_ms }),
    },
  };
}

export function mediaSnapshot(row: MediaRow) {
  if (row.sha256 === null || row.mime === null || row.bytes === null) {
    throw new Error(`media asset ${row.id} is attached but not ready`);
  }
  return {
    assetId: row.id,
    sha256: row.sha256.toString('hex'),
    kind: row.kind,
    mime: row.mime,
    bytes: Number(row.bytes),
    ...(row.width === null ? {} : { width: row.width }),
    ...(row.height === null ? {} : { height: row.height }),
    ...(row.duration_ms === null ? {} : { durationMs: row.duration_ms }),
    altText: row.alt_text,
    aiGenerated: row.ai_generated,
    transform: row.transform,
    ...coverSnapshot(row),
  };
}

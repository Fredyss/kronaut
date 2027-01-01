import type { TenantDb } from '@kronaut/db';
import { ORIGINAL_STORED } from './original.ts';

export interface DamagedThumbnail {
  readonly workspaceId: string;
  readonly mediaId: string;
  readonly key: string;
}

export interface Master {
  readonly key: string;
  readonly sha256: Buffer;
  readonly bytes: number;
  readonly durationMs: number;
}

export interface NewThumbnail {
  readonly key: string;
  readonly sha256: Buffer;
  readonly bytes: number;
}

function markedRow(trx: TenantDb, { workspaceId, mediaId, key }: DamagedThumbnail) {
  return trx
    .selectFrom('media_renditions')
    .select('id')
    .where('workspace_id', '=', workspaceId)
    .where('media_asset_id', '=', mediaId)
    .where('storage_key', '=', key)
    .where('purpose', '=', 'thumb_768')
    .where('damaged_at', 'is not', null);
}

// The video that a damaged thumbnail can be made from. Null when it has no original, or when the mark is gone.
export async function masterOf(trx: TenantDb, thumbnail: DamagedThumbnail): Promise<Master | null> {
  const { workspaceId, mediaId } = thumbnail;
  const row = await trx
    .selectFrom('media_assets')
    .select(['storage_key', 'sha256', 'bytes', 'duration_ms'])
    .where('workspace_id', '=', workspaceId)
    .where('id', '=', mediaId)
    .where('kind', '=', 'video')
    .where(ORIGINAL_STORED)
    .where(({ exists }) => exists(markedRow(trx, thumbnail)))
    .executeTakeFirst();
  if (row === undefined) return null;
  const { storage_key: key, sha256, bytes, duration_ms: durationMs } = row;
  if (sha256 === null || bytes === null || durationMs === null) return null;
  return { key, sha256, bytes: Number(bytes), durationMs };
}

// Under the locks on both storage keys. The video's row keeps the library's clean-up out, which removes the files that
// the rows name once it holds that row. False when the thumbnail is gone or good again.
export async function lockThumbnail(trx: TenantDb, thumbnail: DamagedThumbnail): Promise<boolean> {
  await trx
    .selectFrom('media_assets')
    .select('id')
    .where('workspace_id', '=', thumbnail.workspaceId)
    .where('id', '=', thumbnail.mediaId)
    .forKeyShare()
    .execute();
  return (await markedRow(trx, thumbnail).forUpdate().executeTakeFirst()) !== undefined;
}

export async function replaceThumbnail(
  trx: TenantDb,
  { workspaceId, key }: DamagedThumbnail,
  made: NewThumbnail,
): Promise<void> {
  await trx
    .updateTable('media_renditions')
    .set({ storage_key: made.key, sha256: made.sha256, bytes: made.bytes, damaged_at: null })
    .where('workspace_id', '=', workspaceId)
    .where('storage_key', '=', key)
    .execute();
}

export async function hasDamagedThumbnail(
  trx: TenantDb,
  { workspaceId, mediaId }: Omit<DamagedThumbnail, 'key'>,
): Promise<boolean> {
  const row = await trx
    .selectFrom('media_renditions')
    .select('id')
    .where('workspace_id', '=', workspaceId)
    .where('media_asset_id', '=', mediaId)
    .where('purpose', '=', 'thumb_768')
    .where('damaged_at', 'is not', null)
    .limit(1)
    .executeTakeFirst();
  return row !== undefined;
}

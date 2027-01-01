import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import { lockStorageKeys } from './key-lock.ts';
import { PUT_BACK } from './original.ts';
import { WAIT_AGAIN } from './wait.ts';

export interface VideoRef {
  readonly workspaceId: string;
  readonly mediaId: string;
}

export interface VideoFile extends VideoRef {
  readonly key: string;
}

function rowsOf(trx: TenantDb, { workspaceId }: Pick<VideoRef, 'workspaceId'>) {
  return trx
    .selectFrom('media_assets')
    .where('workspace_id', '=', workspaceId)
    .where('state', '=', 'ready')
    .where('original_purged_at', 'is not', null);
}

function setOf(trx: TenantDb, { workspaceId, mediaId }: VideoRef) {
  return trx
    .updateTable('media_assets')
    .where('workspace_id', '=', workspaceId)
    .where('id', '=', mediaId);
}

// Keeps everyone out who may need the original: a use holds its row FOR KEY SHARE. The key comes first, so this and a
// delete in the library never queue for the row (Lock order, chapter 05). Ask what holds the video back in a new
// statement after this.
export async function lockVideo(
  trx: TenantDb,
  { workspaceId, mediaId, key }: VideoFile,
): Promise<void> {
  await lockStorageKeys(trx, [key]);
  await lockable(trx, workspaceId, [mediaId]).execute();
}

function lockable(trx: TenantDb, workspaceId: string, mediaIds: readonly string[]) {
  return trx
    .selectFrom('media_assets')
    .select('id')
    .where('workspace_id', '=', workspaceId)
    .where('id', 'in', mediaIds)
    .orderBy('id')
    .forUpdate();
}

// The same for those of many videos that nobody else holds. It never waits, so it is in nobody's way.
export async function lockFreeVideos(
  trx: TenantDb,
  workspaceId: string,
  mediaIds: readonly string[],
): Promise<string[]> {
  const rows = await lockable(trx, workspaceId, mediaIds).skipLocked().execute();
  return rows.map((row) => row.id);
}

// Clearing takes two steps, so a crash between them loses nothing. This is the first: from now on the video counts as
// cleared, and its file still lies there.
export async function beginClearing(trx: TenantDb, video: VideoRef): Promise<void> {
  const begun = { original_purged_at: sql<Date>`now()`, original_removed_at: null, ...WAIT_AGAIN };
  await setOf(trx, video)
    .set({ ...begun, updated_at: sql<Date>`now()` })
    .execute();
}

export async function endClearing(trx: TenantDb, video: VideoRef): Promise<void> {
  await setOf(trx, video).set({ original_removed_at: sql<Date>`now()` }).execute();
}

// The videos whose clearing was begun and not ended.
export async function begunClearings(trx: TenantDb, workspaceId: string): Promise<VideoFile[]> {
  const rows = await rowsOf(trx, { workspaceId })
    .select(['id', 'storage_key'])
    .where('original_removed_at', 'is', null)
    .orderBy('id')
    .execute();
  return rows.map((row) => ({ workspaceId, mediaId: row.id, key: row.storage_key }));
}

// Under the lock on the storage key. Null when an upload put the file back meanwhile, or the clearing was ended.
export async function lockBegun(
  trx: TenantDb,
  { mediaId, ...video }: VideoFile,
): Promise<{ readonly sha256: Buffer | null } | null> {
  const row = await rowsOf(trx, video)
    .select('sha256')
    .where('id', '=', mediaId)
    .where('original_removed_at', 'is', null)
    .forUpdate()
    .executeTakeFirst();
  return row ?? null;
}

// The same for a video whose file is gone, so one that is there came from somewhere else.
export async function lockCleared(trx: TenantDb, file: VideoFile): Promise<boolean> {
  const row = await rowsOf(trx, file)
    .select('id')
    .where('id', '=', file.mediaId)
    .where('storage_key', '=', file.key)
    .where('original_removed_at', 'is not', null)
    .forUpdate()
    .executeTakeFirst();
  return row !== undefined;
}

export async function undoClearing(trx: TenantDb, video: VideoRef): Promise<void> {
  await setOf(trx, video)
    .set({ ...PUT_BACK, updated_at: sql<Date>`now()` })
    .execute();
}

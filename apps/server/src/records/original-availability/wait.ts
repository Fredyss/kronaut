import type { TenantDb } from '@kronaut/db';
import { type RawBuilder, sql } from 'kysely';

// The one clock of a video that waits to be cleared, media_assets.free_since: since when nothing needs its original any
// more (PRD-020). Only the task media_clearing starts it. Whatever needs the video in between empties it.
export const WAIT_AGAIN = { free_since: null } as const;

// For whoever changes the rows of several videos that posts can use: the weaker lock on all of them first, then the
// stronger one, both by id. So they never queue behind an edit in the library that waits for a post with these videos.
export async function lockMediaToChange(
  trx: TenantDb,
  workspaceId: string,
  mediaIds: readonly string[],
): Promise<void> {
  if (mediaIds.length === 0) return;
  const videos = trx
    .selectFrom('media_assets')
    .select('id')
    .where('workspace_id', '=', workspaceId)
    .where('id', 'in', mediaIds)
    .orderBy('id');
  await videos.forKeyShare().execute();
  await videos.forNoKeyUpdate().execute();
}

export async function waitAgain(
  trx: TenantDb,
  workspaceId: string,
  mediaIds: readonly string[],
): Promise<void> {
  if (mediaIds.length === 0) return;
  await lockMediaToChange(trx, workspaceId, mediaIds);
  await trx
    .updateTable('media_assets')
    .set(WAIT_AGAIN)
    .where('workspace_id', '=', workspaceId)
    .where('id', 'in', mediaIds)
    .execute();
}

const waiting = (trx: TenantDb, workspaceId: string) =>
  trx
    .selectFrom('media_assets')
    .select('id')
    .where('workspace_id', '=', workspaceId)
    .where('free_since', 'is not', null)
    .orderBy('id');

// Every video of the workspace that waits, so it is never held up by one that is still being converted. Whoever calls
// it holds the workspace's row or that of its clearing settings, so no clock is started meanwhile. Its locks
// go as in lockMediaToChange.
async function changeWaits(
  trx: TenantDb,
  workspaceId: string,
  since: RawBuilder<Date> | null,
): Promise<void> {
  await waiting(trx, workspaceId).forKeyShare().execute();
  await waiting(trx, workspaceId).forNoKeyUpdate().execute();
  await trx
    .updateTable('media_assets')
    .set({ free_since: since })
    .where('workspace_id', '=', workspaceId)
    .where('free_since', 'is not', null)
    .execute();
}

export async function restartWaits(trx: TenantDb, workspaceId: string): Promise<void> {
  await changeWaits(trx, workspaceId, null);
}

// Moves every clock forward, but never past now.
export async function prolongWaits(
  trx: TenantDb,
  workspaceId: string,
  lost: RawBuilder<unknown>,
): Promise<void> {
  await changeWaits(trx, workspaceId, sql<Date>`least(now(), free_since + ${lost})`);
}

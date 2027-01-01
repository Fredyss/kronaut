import type { Actor, TenantDb } from '@kronaut/db';
import {
  beginClearing,
  endClearing,
  lockBegun,
  undoClearing,
  type VideoFile,
  type VideoRef,
} from '../../../records/original-availability/clearing.ts';
import type { StoredVideo } from '../../../records/original-availability/held.ts';
import { lockStorageKeys } from '../../../records/original-availability/key-lock.ts';
import {
  checkFile,
  type StoredFilesDeps,
} from '../../../records/original-availability/stored-files.ts';
import { thumbnailOf } from '../../../records/original-availability/thumbnail.ts';
import { recordMedia, workerRecorder } from '../media-audit.ts';
import { mayClear, mayWork, stillDue } from './visit.ts';

const SYSTEM: Actor = { kind: 'system' };

export type Begun = 'begun' | 'left' | 'stop';
export type Ended = 'removed' | 'gone' | 'undone' | 'left' | 'stop';

async function record(trx: TenantDb, video: VideoRef, action: string): Promise<void> {
  await recordMedia(trx, await workerRecorder(trx, video.workspaceId, SYSTEM), video, action);
}

async function thumbnailGood(deps: StoredFilesDeps, video: VideoRef): Promise<boolean> {
  const thumbnail = await deps.db.withTenant(video.workspaceId, SYSTEM, (trx) =>
    thumbnailOf(trx, video),
  );
  return thumbnail !== null && (await checkFile(deps, thumbnail)) === 'good';
}

// An export lists the files first and copies them over hours, so nothing goes until it has ended.
async function exportRuns(trx: TenantDb, workspaceId: string): Promise<boolean> {
  const row = await trx
    .selectFrom('workspace_exports')
    .select('id')
    .where('workspace_id', '=', workspaceId)
    .where('state', 'in', ['queued', 'running'])
    .executeTakeFirst();
  return row !== undefined;
}

// The first step. All that was asked before is asked again, because a person or a post may have come first. The
// thumbnail is what stays, so it is read in full right before.
export async function beginOne(
  deps: StoredFilesDeps,
  workspaceId: string,
  due: StoredVideo,
): Promise<Begun> {
  const video = { workspaceId, mediaId: due.id };
  if (!(await thumbnailGood(deps, video))) return 'left';
  return await deps.db.withTenant(workspaceId, SYSTEM, async (trx) => {
    if (!(await mayClear(trx, workspaceId)) || (await exportRuns(trx, workspaceId))) return 'stop';
    if (!(await stillDue(trx, workspaceId, due))) return 'left';
    await beginClearing(trx, video);
    await record(trx, video, 'media.cleared');
    return 'begun';
  });
}

async function endLocked(
  { store }: StoredFilesDeps,
  trx: TenantDb,
  { sha256, ...video }: VideoFile & { readonly sha256: Buffer | null },
): Promise<Ended> {
  const thumbnail = await thumbnailOf(trx, video);
  const kept = thumbnail === null ? null : await store.check(thumbnail.key, thumbnail.sha256);
  const there = await store.has(video.key);
  if (there && kept?.state !== 'good') {
    // The change-over to encrypted files passes a cleared video by, so this one may still be plain (ADR-0124).
    if (sha256 !== null) await store.renew(video.key, sha256);
    await undoClearing(trx, video);
    await record(trx, video, 'media.clearing_undone');
    return 'undone';
  }
  if (there) await store.delete(video.key);
  await endClearing(trx, video);
  return there ? 'removed' : 'gone';
}

// The second step, under the lock on the storage key that uploads take too. While the thumbnail can't be read, the
// video is given back. A run that stopped in between leaves it to the next one, whether the setting is still on or not.
export async function endOne(deps: StoredFilesDeps, video: VideoFile): Promise<Ended> {
  const { workspaceId, key } = video;
  const ended = await deps.db.withTenant(workspaceId, SYSTEM, async (trx) => {
    if (!(await mayWork(trx, workspaceId))) return 'stop';
    await lockStorageKeys(trx, [key]);
    const begun = await lockBegun(trx, video);
    return begun === null ? 'left' : await endLocked(deps, trx, { ...video, ...begun });
  });
  // Marks the thumbnail, so the daily look makes it anew.
  if (ended === 'undone') await thumbnailGood(deps, video);
  return ended;
}

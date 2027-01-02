import { toDate } from '@kronaut/core';
import type { Actor, Database, TenantDb } from '@kronaut/db';
import type { MediaStore } from '@kronaut/media';
import type { Temporal } from 'temporal-polyfill';
import { lockCleared, undoClearing } from '../../../records/original-availability/clearing.ts';
import { lockStorageKeys } from '../../../records/original-availability/key-lock.ts';
import type { ClearedFile } from '../../../records/original-availability/listing.ts';
import { recordMedia, workerRecorder } from '../media-audit.ts';
import { isPaused } from './paused.ts';

export interface ClearedDeps {
  readonly db: Database;
  readonly store: MediaStore;
  readonly now: () => Temporal.Instant;
}

export type ClearedOutcome = 'gone' | 'undone' | 'removed' | 'left';

const SYSTEM: Actor = { kind: 'system' };
const WRONG_FILE_DAYS = 7;

async function mayGo({ store, now }: ClearedDeps, trx: TenantDb, key: string): Promise<boolean> {
  const arrived = await store.arrivedAt(key);
  if (arrived === null || arrived >= toDate(now().subtract({ hours: WRONG_FILE_DAYS * 24 }))) {
    return false;
  }
  return !(await isPaused(trx));
}

// A restore, an old folder or a late upload can bring the file of a cleared video back. A good one counts, whatever
// the row says. One with other bytes goes, but not before a person had a week to look at it, and never while a restore
// waits for its release. The file is read again under the lock, because an upload may have put a good one there since.
export async function lookAtCleared(
  deps: ClearedDeps,
  file: ClearedFile,
  signal: AbortSignal,
): Promise<ClearedOutcome> {
  const { db, store } = deps;
  const { workspaceId, mediaId, key, sha256 } = file;
  if (!(await store.has(key))) return 'gone';
  if ((await store.check(key, sha256, signal)).state === 'away') return 'left';
  return await db.withTenant(workspaceId, SYSTEM, async (trx) => {
    await lockStorageKeys(trx, [key]);
    if (!(await lockCleared(trx, file))) return 'gone';
    const found = await store.check(key, sha256, signal);
    // Encrypted with the newest key before it counts again: the change-over passed it by (ADR-0124).
    const { state } = found.state === 'good' ? await store.renew(key, sha256, { signal }) : found;
    if (state === 'good') {
      await undoClearing(trx, file);
      const recorder = await workerRecorder(trx, workspaceId, SYSTEM);
      await recordMedia(trx, recorder, { workspaceId, mediaId }, 'media.clearing_undone');
      return 'undone';
    }
    if (state !== 'damaged' || !(await mayGo(deps, trx, key))) return 'left';
    await store.delete(key);
    return 'removed';
  });
}

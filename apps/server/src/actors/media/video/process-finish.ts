import type { Actor, Database, TenantDb } from '@kronaut/db';
import type { MediaStore } from '@kronaut/media';
import { sql } from 'kysely';
import { enqueueMediaCheck, type MediaJob } from '../../../infrastructure/jobs/media-jobs.ts';
import { lockStorageKeys } from '../../../records/original-availability/key-lock.ts';
import { ORIGINAL_COLUMNS, PUT_BACK } from '../../../records/original-availability/original.ts';
import {
  hasDamagedThumbnail,
  POSTER_TRANSFORM,
} from '../../../records/original-availability/thumbnail.ts';
import { holdPicturesOf } from '../labelled.ts';
import {
  lastMarkedBy,
  type ReuploadRecorders,
  recordReupload,
  workerRecorder,
} from '../media-audit.ts';
import type { Poster } from './poster.ts';

export type RejectedReason =
  | 'video_stream_missing'
  | 'video_too_short'
  | 'video_too_long'
  | 'video_unreadable'
  | 'video_too_large';

export interface ProcessedVideo {
  readonly key: string;
  readonly sha256: Buffer;
  readonly sourceSha256: Buffer;
  readonly bytes: number;
  readonly width: number;
  readonly height: number;
  readonly durationMs: number;
  readonly frameRateMilli: number | null;
  readonly poster: Poster;
}

const SYSTEM: Actor = { kind: 'system' };

function lockProcessing(trx: TenantDb, job: MediaJob) {
  return trx
    .selectFrom('media_assets')
    .select(['ai_generated', 'ai_locked', 'deleted_at', 'created_at'])
    .select(['uploaded_by_user_id', 'uploaded_by_grant_id'])
    .where('workspace_id', '=', job.workspaceId)
    .where('id', '=', job.id)
    .where('state', '=', 'processing')
    .forUpdate()
    .executeTakeFirst();
}

type Processing = NonNullable<Awaited<ReturnType<typeof lockProcessing>>>;

function uploaderOf(row: Processing): Actor {
  if (row.uploaded_by_grant_id !== null) return { kind: 'grant', id: row.uploaded_by_grant_id };
  if (row.uploaded_by_user_id !== null) return { kind: 'user', id: row.uploaded_by_user_id };
  return SYSTEM;
}

async function recordersOf(
  trx: TenantDb,
  { workspaceId, id }: MediaJob,
  incoming: Processing,
): Promise<ReuploadRecorders> {
  const uploader = uploaderOf(incoming);
  const markedBy = incoming.ai_generated
    ? await lastMarkedBy(trx, { workspaceId, mediaId: id }, incoming.created_at)
    : undefined;
  return {
    restore: await workerRecorder(trx, workspaceId, uploader),
    mark: await workerRecorder(trx, workspaceId, markedBy ?? uploader),
  };
}

// After the upload, and in a lock that lets posts use the video: a draft with both can hold it and wait for the upload.
// The weaker lock comes first, so the upload never queues behind an edit in the library that waits for such a draft.
async function lockStored(trx: TenantDb, { workspaceId, id }: MediaJob, key: string) {
  const stored = trx
    .selectFrom('media_assets')
    .select(['id', 'ai_generated', 'ai_locked', 'deleted_at', ...ORIGINAL_COLUMNS])
    .where('workspace_id', '=', workspaceId)
    .where('storage_key', '=', key)
    .where('id', '<>', id);
  await stored.forKeyShare().execute();
  return await stored.forNoKeyUpdate().executeTakeFirst();
}

async function keepDuplicate(
  trx: TenantDb,
  job: MediaJob,
  key: string,
  incoming: Processing,
): Promise<boolean> {
  const existing = await lockStored(trx, job, key);
  if (existing === undefined) return false;
  const after = {
    ai_generated: existing.ai_generated || incoming.ai_generated,
    ai_locked: existing.ai_locked || incoming.ai_locked,
  };
  const recorders = await recordersOf(trx, job, incoming);
  const target = { workspaceId: job.workspaceId, mediaId: existing.id };
  await recordReupload(trx, recorders, target, { before: existing, after });
  if (incoming.ai_generated) await holdPicturesOf(trx, job.workspaceId, existing.id);
  await trx
    .updateTable('media_assets')
    .set({
      ...after,
      deleted_at: null,
      ...PUT_BACK,
      updated_at: sql<Date>`now()`,
    })
    .where('workspace_id', '=', job.workspaceId)
    .where('id', '=', existing.id)
    .execute();
  await trx
    .updateTable('media_assets')
    .set({
      state: 'rejected',
      rejected_reason: 'video_duplicate',
      duplicate_of_id: existing.id,
      updated_at: sql<Date>`now()`,
    })
    .where('workspace_id', '=', job.workspaceId)
    .where('id', '=', job.id)
    .execute();
  if (await hasDamagedThumbnail(trx, target)) await enqueueMediaCheck(trx, { from: 'start' });
  return true;
}

async function markReady(trx: TenantDb, job: MediaJob, video: ProcessedVideo): Promise<void> {
  await trx
    .updateTable('media_assets')
    .set({
      state: 'ready',
      storage_key: video.key,
      sha256: video.sha256,
      source_sha256: video.sourceSha256,
      mime: 'video/mp4',
      bytes: video.bytes,
      width: video.width,
      height: video.height,
      duration_ms: video.durationMs,
      frame_rate_milli: video.frameRateMilli,
      updated_at: sql<Date>`now()`,
    })
    .where('workspace_id', '=', job.workspaceId)
    .where('id', '=', job.id)
    .execute();
  await trx
    .insertInto('media_renditions')
    .values({
      workspace_id: job.workspaceId,
      media_asset_id: job.id,
      purpose: 'thumb_768',
      transform_hash: POSTER_TRANSFORM,
      storage_key: video.poster.key,
      sha256: video.poster.sha256,
      mime: 'image/webp',
      bytes: video.poster.picture.byteLength,
    })
    .onConflict((oc) =>
      oc.columns(['workspace_id', 'media_asset_id', 'transform_hash']).doNothing(),
    )
    .execute();
}

export class StoredObjectMissing extends Error {
  constructor() {
    super('a converted video object vanished before its row was written; the job retries');
    this.name = 'StoredObjectMissing';
  }
}

interface Finishing {
  readonly db: Database;
  readonly store: MediaStore;
}

function withStored<T>(
  { db, store }: Finishing,
  job: MediaJob,
  keys: readonly string[],
  finish: (trx: TenantDb, row: Processing) => Promise<T>,
): Promise<T | 'skipped'> {
  return db.withTenant(job.workspaceId, SYSTEM, async (trx) => {
    // The media GC removes an object only under this lock, so a present object stays until commit.
    await lockStorageKeys(trx, keys);
    for (const key of keys) if (!(await store.has(key))) throw new StoredObjectMissing();
    const row = await lockProcessing(trx, job);
    if (row === undefined || row.deleted_at !== null) return 'skipped';
    return await finish(trx, row);
  });
}

export function finishMedia(
  deps: Finishing,
  job: MediaJob,
  video: ProcessedVideo,
): Promise<'ready' | 'duplicate' | 'skipped'> {
  return withStored(deps, job, [video.key, video.poster.key], async (trx, row) => {
    if (await keepDuplicate(trx, job, video.key, row)) return 'duplicate';
    await markReady(trx, job, video);
    return 'ready';
  });
}

export function finishPutBack(
  deps: Finishing,
  job: MediaJob,
  key: string,
): Promise<'duplicate' | 'unknown' | 'skipped'> {
  return withStored(deps, job, [key], async (trx, row) =>
    (await keepDuplicate(trx, job, key, row)) ? 'duplicate' : 'unknown',
  );
}

export async function rejectMedia(
  db: Database,
  job: MediaJob,
  reason: RejectedReason,
): Promise<void> {
  await db.withTenant(job.workspaceId, SYSTEM, async (trx) => {
    if ((await lockProcessing(trx, job)) === undefined) return;
    await trx
      .updateTable('media_assets')
      .set({ state: 'rejected', rejected_reason: reason, updated_at: sql<Date>`now()` })
      .where('workspace_id', '=', job.workspaceId)
      .where('id', '=', job.id)
      .execute();
  });
}

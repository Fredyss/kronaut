import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import { CRON_TASKS } from './cron-tasks.ts';
import { JOBS } from './jobs.ts';

export interface MediaJob {
  readonly workspaceId: string;
  readonly id: string;
}

const MEDIA_PROCESS_ATTEMPTS = 3;
const MEDIA_IMPORT_ATTEMPTS = 3;

// One of the jobs that read all stored files runs at a time.
export const STORED_FILES_QUEUE = 'stored-files';
export const MEDIA_CHECK_KEY = 'media_check';
const MEDIA_CHECK_NEXT_KEY = 'media_check_next';

// How far a look has come: at its beginning, after a marked file, or in the weekly part, whose place each workspace keeps.
export type MediaCheckPlace =
  'start' | 'weekly' | { readonly workspaceId: string; readonly key: string };

export function mediaJobKey(mediaId: string): string {
  return `media:${mediaId}`;
}

export async function enqueueMediaProcess(trx: TenantDb, job: MediaJob): Promise<void> {
  const payload = JSON.stringify({ workspaceId: job.workspaceId, id: job.id });
  await sql`
    select graphile_worker.add_job(${JOBS.mediaProcess}, ${payload}::json,
      queue_name := 'media',
      max_attempts := ${MEDIA_PROCESS_ATTEMPTS},
      job_key := ${mediaJobKey(job.id)},
      job_key_mode := 'preserve_run_at')
  `.execute(trx);
}

export async function enqueueMediaImport(trx: TenantDb, job: MediaJob): Promise<void> {
  const payload = JSON.stringify({ workspaceId: job.workspaceId, id: job.id });
  await sql`
    select graphile_worker.add_job(${JOBS.mediaImport}, ${payload}::json,
      queue_name := 'media-import',
      max_attempts := ${MEDIA_IMPORT_ATTEMPTS},
      job_key := ${`media-import:${job.id}`},
      job_key_mode := 'preserve_run_at')
  `.execute(trx);
}

export interface MediaCheckRun {
  readonly from: MediaCheckPlace;
  // Why an earlier run of the same look failed.
  readonly failed?: string | undefined;
}

// A start and the next part of a look wait side by side, so neither takes the other's place in the queue.
export async function enqueueMediaCheck(trx: TenantDb, run: MediaCheckRun): Promise<void> {
  const payload = JSON.stringify(run);
  const key = run.from === 'start' ? MEDIA_CHECK_KEY : MEDIA_CHECK_NEXT_KEY;
  await sql`
    select graphile_worker.add_job(${CRON_TASKS.mediaCheck}, ${payload}::json,
      queue_name := ${STORED_FILES_QUEUE},
      max_attempts := 1,
      job_key := ${key},
      job_key_mode := 'replace')
  `.execute(trx);
}

// Gives the reason that the dropped run would have gone on with. One that ran and failed also waits under this key, but
// its look is over and has told its reason.
export async function dropNextMediaCheck(trx: TenantDb): Promise<string | undefined> {
  const { rows } = await sql<{ failed: string | null }>`
    select case when attempts < max_attempts then payload->>'failed' end as failed
      from graphile_worker.remove_job(${MEDIA_CHECK_NEXT_KEY})`.execute(trx);
  return rows[0]?.failed ?? undefined;
}

export async function enqueueDamagedCount(trx: TenantDb): Promise<void> {
  const task = CRON_TASKS.damagedFiles;
  await sql`
    select graphile_worker.add_job(${task}, max_attempts := 1, job_key := ${task})`.execute(trx);
}

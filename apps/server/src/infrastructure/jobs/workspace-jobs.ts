import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import type { Temporal } from 'temporal-polyfill';
import { JOBS } from './jobs.ts';

export interface WorkspaceExportJob {
  readonly workspaceId: string;
  readonly id: string;
}

const WORKSPACE_EXPORT_ATTEMPTS = 3;

export function workspaceExportJobKey(exportId: string): string {
  return `workspace-export:${exportId}`;
}

export async function enqueueWorkspaceExport(
  trx: TenantDb,
  job: WorkspaceExportJob,
): Promise<void> {
  const payload = JSON.stringify({ workspaceId: job.workspaceId, id: job.id });
  await sql`
    select graphile_worker.add_job(${JOBS.workspaceExport}, ${payload}::json,
      queue_name := 'workspace-export',
      max_attempts := ${WORKSPACE_EXPORT_ATTEMPTS},
      job_key := ${workspaceExportJobKey(job.id)},
      job_key_mode := 'preserve_run_at')
  `.execute(trx);
}

interface Notified {
  readonly workspaceId: string;
  readonly userId: string;
}

export type WorkspaceNoticeJob = Notified &
  (
    | { readonly notice: 'export_ready'; readonly exportId: string }
    | { readonly notice: 'deletion_requested' }
  );

const WORKSPACE_NOTICE_ATTEMPTS = 10;

export async function enqueueWorkspaceNotice(
  trx: TenantDb,
  job: WorkspaceNoticeJob,
  runAt: Temporal.Instant | null = null,
): Promise<void> {
  const at = runAt === null ? null : runAt.toString();
  await sql`
    select graphile_worker.add_job(${JOBS.workspaceNotice},
      ${JSON.stringify(job)}::json,
      queue_name := 'workspace-notice',
      run_at := coalesce(${at}::timestamptz, now()),
      max_attempts := ${WORKSPACE_NOTICE_ATTEMPTS})
  `.execute(trx);
}

const STOP_POSTS_ATTEMPTS = 10;

export async function enqueueStopPosts(trx: TenantDb, workspaceId: string): Promise<void> {
  await sql`
    select graphile_worker.add_job(${JOBS.workspaceStopPosts},
      ${JSON.stringify({ workspaceId })}::json,
      max_attempts := ${STOP_POSTS_ATTEMPTS},
      job_key := ${`workspace-stop:${workspaceId}`},
      job_key_mode := 'replace')
  `.execute(trx);
}

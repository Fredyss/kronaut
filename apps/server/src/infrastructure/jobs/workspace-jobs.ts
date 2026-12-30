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

export const WORKSPACE_NOTICES = ['export_ready'] as const;

export interface WorkspaceNoticeJob {
  readonly workspaceId: string;
  readonly userId: string;
  readonly notice: (typeof WORKSPACE_NOTICES)[number];
  readonly exportId: string;
}

const WORKSPACE_NOTICE_ATTEMPTS = 10;

export async function enqueueWorkspaceNotice(
  trx: TenantDb,
  job: WorkspaceNoticeJob,
  runAt: Temporal.Instant | null = null,
): Promise<void> {
  const { workspaceId, userId, notice, exportId } = job;
  const at = runAt === null ? null : runAt.toString();
  await sql`
    select graphile_worker.add_job(${JOBS.workspaceNotice},
      ${JSON.stringify({ workspaceId, userId, notice, exportId })}::json,
      queue_name := 'workspace-notice',
      run_at := coalesce(${at}::timestamptz, now()),
      max_attempts := ${WORKSPACE_NOTICE_ATTEMPTS})
  `.execute(trx);
}

import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';

export const JOBS = {
  publish: 'publish',
  verify: 'verify',
  refreshCredential: 'refresh_credential',
  revokeCredential: 'revoke_credential',
  mediaProcess: 'media_process',
  mediaImport: 'media_import',
  metaLifecycle: 'meta_lifecycle',
  emptyChannel: 'empty_channel',
  emptiedLog: 'emptied_log',
  rss: 'rss',
  shortLinks: 'short_links',
  securityNotice: 'security_notice',
  workspaceExport: 'workspace_export',
  workspaceNotice: 'workspace_notice',
  workspaceStopPosts: 'workspace_stop_posts',
  connectionEnded: 'connection_ended',
} as const;

export interface RevokeJob {
  readonly workspaceId: string;
  readonly accountId: string;
}

export interface EmptyChannelJob {
  readonly requestId: string;
  readonly workspaceId: string;
  readonly accountId: string;
}

export interface FeedJob {
  readonly workspaceId: string;
  readonly id: string;
}

const REVOKE_ATTEMPTS = 8;
const META_LIFECYCLE_ATTEMPTS = 8;
// From the tenth try on the job waits six hours each time, so it goes on for about 30 days.
const EMPTIED_LOG_ATTEMPTS = 125;

// How long a queued revoke or line of the deletion log waits for the broker, whose answer may be lost.
export const LOST_ANSWER_SECONDS = 60;

export async function enqueueRevoke(
  trx: TenantDb,
  channel: RevokeJob,
  delaySeconds: number,
): Promise<void> {
  const payload = JSON.stringify(channel);
  await sql`
    select graphile_worker.add_job(${JOBS.revokeCredential}, ${payload}::json,
      run_at := now() + make_interval(secs => ${delaySeconds}),
      max_attempts := ${REVOKE_ATTEMPTS},
      job_key := ${`revoke:${channel.accountId}`},
      job_key_mode := 'replace')
  `.execute(trx);
}

export async function enqueueMetaLifecycle(trx: TenantDb, requestId: string): Promise<void> {
  const payload = JSON.stringify({ requestId });
  await sql`
    select graphile_worker.add_job(${JOBS.metaLifecycle}, ${payload}::json,
      max_attempts := ${META_LIFECYCLE_ATTEMPTS},
      job_key := ${`meta:${requestId}`},
      job_key_mode := 'preserve_run_at')
  `.execute(trx);
}

// Everything the job needs stands in the audit log, so it can wait until the deletion log takes lines again.
export async function enqueueEmptiedLog(
  trx: TenantDb,
  requestId: string,
  delaySeconds = 0,
): Promise<void> {
  const payload = JSON.stringify({ requestId });
  await sql`
    select graphile_worker.add_job(${JOBS.emptiedLog}, ${payload}::json,
      run_at := now() + make_interval(secs => ${delaySeconds}),
      max_attempts := ${EMPTIED_LOG_ATTEMPTS},
      job_key := ${`emptied:${requestId}`},
      job_key_mode := 'replace')
  `.execute(trx);
}

export async function enqueueEmptyChannel(trx: TenantDb, job: EmptyChannelJob): Promise<void> {
  const payload = JSON.stringify(job);
  await sql`
    select graphile_worker.add_job(${JOBS.emptyChannel}, ${payload}::json,
      max_attempts := ${META_LIFECYCLE_ATTEMPTS},
      job_key := ${`empty:${job.accountId}`},
      job_key_mode := 'replace')
  `.execute(trx);
}

// Feed failures are tracked on the feed and the next rss_poll queues the check again.
export async function enqueueFeedCheck(
  trx: TenantDb,
  job: FeedJob,
  runAt: Date | null = null,
): Promise<void> {
  const payload = JSON.stringify({ workspaceId: job.workspaceId, id: job.id });
  await sql`
    select graphile_worker.add_job(${JOBS.rss}, ${payload}::json,
      queue_name := 'rss',
      run_at := coalesce(${runAt}::timestamptz, now()),
      max_attempts := 1,
      job_key := ${`rss:${job.id}`},
      job_key_mode := 'preserve_run_at')
  `.execute(trx);
}

export interface ConnectionEndedJob {
  readonly workspaceId: string;
  readonly grantId: string;
  readonly endedBy: string | null;
}

const CONNECTION_ENDED_ATTEMPTS = 10;

async function addConnectionEnded(
  trx: TenantDb,
  { workspaceId, grantId, endedBy }: ConnectionEndedJob,
  key: string,
): Promise<void> {
  const payload = JSON.stringify({ workspaceId, grantId, endedBy });
  await sql`
    select graphile_worker.add_job(${JOBS.connectionEnded}, ${payload}::json,
      queue_name := 'connection-ended',
      max_attempts := ${CONNECTION_ENDED_ATTEMPTS},
      job_key := ${`${key}:${grantId}`},
      job_key_mode := 'replace')
  `.execute(trx);
}

export function enqueueConnectionEnded(trx: TenantDb, job: ConnectionEndedJob): Promise<void> {
  return addConnectionEnded(trx, job, 'connection-ended');
}

// Its own key: the sweep's repeat must never replace a first job that is still waiting to be retried.
export function repeatConnectionEnded(trx: TenantDb, job: ConnectionEndedJob): Promise<void> {
  return addConnectionEnded(trx, job, 'connection-cover');
}

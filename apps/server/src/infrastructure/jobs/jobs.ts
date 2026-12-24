import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import type { Temporal } from 'temporal-polyfill';

export const JOBS = {
  publish: 'publish',
  verify: 'verify',
  refreshCredential: 'refresh_credential',
  revokeCredential: 'revoke_credential',
  mediaProcess: 'media_process',
  mediaImport: 'media_import',
  metaLifecycle: 'meta_lifecycle',
  rss: 'rss',
  shortLinks: 'short_links',
  securityNotice: 'security_notice',
  workspaceExport: 'workspace_export',
  workspaceNotice: 'workspace_notice',
  connectionEnded: 'connection_ended',
} as const;

export interface DestinationJob {
  readonly workspaceId: string;
  readonly id: string;
}

export interface RevokeJob {
  readonly workspaceId: string;
  readonly id: string;
  readonly version: number;
}

export interface MediaJob {
  readonly workspaceId: string;
  readonly id: string;
}

export interface FeedJob {
  readonly workspaceId: string;
  readonly id: string;
}

const REVOKE_ATTEMPTS = 8;
const MEDIA_PROCESS_ATTEMPTS = 3;
const MEDIA_IMPORT_ATTEMPTS = 3;
const META_LIFECYCLE_ATTEMPTS = 8;

export async function enqueueRevoke(trx: TenantDb, credential: RevokeJob): Promise<void> {
  const payload = JSON.stringify(credential);
  await sql`
    select graphile_worker.add_job(${JOBS.revokeCredential}, ${payload}::json,
      max_attempts := ${REVOKE_ATTEMPTS},
      job_key := ${`revoke:${credential.id}`},
      job_key_mode := 'replace')
  `.execute(trx);
}

function destinationJobKey(destinationId: string): string {
  return `dest:${destinationId}`;
}

// Retries belong to the destination state machine and the due sweep, never to the queue.
export async function enqueuePublish(
  trx: TenantDb,
  destination: DestinationJob,
  runAt: Temporal.Instant,
): Promise<void> {
  const payload = JSON.stringify({ workspaceId: destination.workspaceId, id: destination.id });
  await sql`
    select graphile_worker.add_job(${JOBS.publish}, ${payload}::json,
      run_at := ${runAt.toString()}::timestamptz,
      max_attempts := 1,
      job_key := ${destinationJobKey(destination.id)},
      job_key_mode := 'replace')
  `.execute(trx);
}

export async function ensurePublishJob(trx: TenantDb, destination: DestinationJob): Promise<void> {
  const payload = JSON.stringify({ workspaceId: destination.workspaceId, id: destination.id });
  await sql`
    select graphile_worker.add_job(${JOBS.publish}, ${payload}::json,
      run_at := now(),
      max_attempts := 1,
      job_key := ${destinationJobKey(destination.id)},
      job_key_mode := 'preserve_run_at')
  `.execute(trx);
}

export async function dequeuePublish(trx: TenantDb, destinationId: string): Promise<void> {
  await sql`select graphile_worker.remove_job(${destinationJobKey(destinationId)})`.execute(trx);
}

function verifyJobKey(destinationId: string): string {
  return `verify:${destinationId}`;
}

async function addVerifyJob(
  trx: TenantDb,
  destination: DestinationJob,
  runAt: Temporal.Instant,
  mode: 'replace' | 'preserve_run_at',
): Promise<void> {
  const payload = JSON.stringify({ workspaceId: destination.workspaceId, id: destination.id });
  await sql`
    select graphile_worker.add_job(${JOBS.verify}, ${payload}::json,
      run_at := ${runAt.toString()}::timestamptz,
      max_attempts := 1,
      job_key := ${verifyJobKey(destination.id)},
      job_key_mode := ${mode})
  `.execute(trx);
}

export function enqueueVerify(
  trx: TenantDb,
  destination: DestinationJob,
  runAt: Temporal.Instant,
): Promise<void> {
  return addVerifyJob(trx, destination, runAt, 'replace');
}

export function ensureVerifyJob(
  trx: TenantDb,
  destination: DestinationJob,
  runAt: Temporal.Instant,
): Promise<void> {
  return addVerifyJob(trx, destination, runAt, 'preserve_run_at');
}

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

export async function enqueueMetaLifecycle(trx: TenantDb, requestId: string): Promise<void> {
  const payload = JSON.stringify({ requestId });
  await sql`
    select graphile_worker.add_job(${JOBS.metaLifecycle}, ${payload}::json,
      max_attempts := ${META_LIFECYCLE_ATTEMPTS},
      job_key := ${`meta:${requestId}`},
      job_key_mode := 'preserve_run_at')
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

const SHORT_LINK_ATTEMPTS = 3;

function shortLinksJobKey(destinationId: string): string {
  return `short-links:${destinationId}`;
}

export async function enqueueShortLinks(trx: TenantDb, destination: DestinationJob): Promise<void> {
  const payload = JSON.stringify({ workspaceId: destination.workspaceId, id: destination.id });
  await sql`
    select graphile_worker.add_job(${JOBS.shortLinks}, ${payload}::json,
      queue_name := 'short-links',
      max_attempts := ${SHORT_LINK_ATTEMPTS},
      job_key := ${shortLinksJobKey(destination.id)},
      job_key_mode := 'replace')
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

export const SECURITY_NOTICES = [
  'password_changed',
  'wrong_codes',
  'codes_switched_off',
  'second_factor_added',
  'second_factor_replaced',
  'second_factor_removed',
  'second_factor_cleared',
  'recovery_codes_renewed',
] as const;

export type SecurityNotice = (typeof SECURITY_NOTICES)[number];

export interface SecurityNoticeJob {
  readonly userId: string;
  readonly notice: SecurityNotice;
  readonly queuedAt: string;
}

const SECURITY_NOTICE_ATTEMPTS = 10;
const SECURITY_NOTICE_QUEUE = 'security-notice';

function securityNoticePayload({ userId, notice, queuedAt }: SecurityNoticeJob): string {
  return JSON.stringify({ userId, notice, queuedAt });
}

export async function enqueueSecurityNotice(trx: TenantDb, job: SecurityNoticeJob): Promise<void> {
  await sql`
    select graphile_worker.add_job(${JOBS.securityNotice}, ${securityNoticePayload(job)}::json,
      queue_name := ${SECURITY_NOTICE_QUEUE},
      max_attempts := ${SECURITY_NOTICE_ATTEMPTS},
      job_key := ${`security-notice:${job.userId}:${job.notice}`},
      job_key_mode := 'replace')
  `.execute(trx);
}

// No job key: a deferred notice must never replace a newer one that is waiting.
export async function deferSecurityNotice(
  trx: TenantDb,
  job: SecurityNoticeJob,
  runAt: Temporal.Instant,
): Promise<void> {
  await sql`
    select graphile_worker.add_job(${JOBS.securityNotice}, ${securityNoticePayload(job)}::json,
      queue_name := ${SECURITY_NOTICE_QUEUE},
      run_at := ${runAt.toString()}::timestamptz,
      max_attempts := ${SECURITY_NOTICE_ATTEMPTS})
  `.execute(trx);
}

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

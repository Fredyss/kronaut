import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import type { Temporal } from 'temporal-polyfill';
import { JOBS } from './jobs.ts';

export interface DestinationJob {
  readonly workspaceId: string;
  readonly id: string;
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

// Each link has a limit of its own. The job's tries outlast a broker that is away for up to half an hour.
const SHORT_LINK_ATTEMPTS = 8;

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

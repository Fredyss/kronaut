import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import type { Temporal } from 'temporal-polyfill';
import { JOBS } from './jobs.ts';

export const SECURITY_NOTICES = [
  'first_password',
  'password_changed',
  'wrong_codes',
  'codes_switched_off',
  'second_factor_added',
  'second_factor_replaced',
  'second_factor_removed',
  'second_factor_cleared',
  'recovery_codes_renewed',
  'first_passkey_added',
  'passkey_added',
  'passkey_removed',
  'last_passkey_removed',
  'app_added',
  'app_removed',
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

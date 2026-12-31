import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import { JOBS } from './jobs.ts';

export interface AudienceCheckJob {
  readonly workspaceId: string;
  readonly accountId: string;
}

// The next audience_read makes up for a check that failed.
export async function enqueueAudienceCheck(
  trx: TenantDb,
  { workspaceId, accountId }: AudienceCheckJob,
): Promise<void> {
  const payload = JSON.stringify({ workspaceId, accountId });
  await sql`
    select graphile_worker.add_job(${JOBS.audienceCheck}, ${payload}::json,
      queue_name := 'audience',
      max_attempts := 1,
      job_key := ${`audience:${accountId}`},
      job_key_mode := 'preserve_run_at')
  `.execute(trx);
}

import type { Actor, Database } from '@kronaut/db';
import { sql } from 'kysely';
import { CRON_TASKS } from '../../infrastructure/jobs/cron-tasks.ts';
import { type SweepDeps, sweepCron } from '../../infrastructure/jobs/workspace-sweep.ts';

export const ATTEMPT_RETENTION_DAYS = 180;
const WALK = { task: CRON_TASKS.attemptRetention, closed: 'visit' } as const;
const DELETE_BATCH = 10_000;
const SYSTEM: Actor = { kind: 'system' };

// What still decides something stays: every attempt of a post on its way, and a permanent failure that ended an earlier
// consent (ADR-0087), which would count again without it.
async function purgeBatch(db: Database, workspaceId: string, batch: number): Promise<number> {
  const { numAffectedRows } = await db.withTenant(workspaceId, SYSTEM, (trx) =>
    sql`delete from publish_attempts where workspace_id = ${workspaceId} and id in (
          select a.id from publish_attempts a
            join post_destinations d on d.workspace_id = a.workspace_id and d.id = a.destination_id
           where a.workspace_id = ${workspaceId}
             and a.finished_at < now() - make_interval(days => ${ATTEMPT_RETENTION_DAYS})
             and d.state not in ('retry_wait', 'publishing', 'verifying')
             and not (a.outcome = 'permanent' and exists (
               select from destination_consents c
                where c.workspace_id = a.workspace_id and c.destination_id = a.destination_id
                  and c.created_at <= a.finished_at))
           limit ${batch})`.execute(trx),
  );
  return Number(numAffectedRows ?? 0);
}

export async function purgeAttempts(
  deps: SweepDeps,
  batch: number = DELETE_BATCH,
): Promise<string> {
  const counts = { workspaces: 0, attempts: 0, failed: 0 };
  return await sweepCron(deps, WALK, counts, async (workspaceId) => {
    counts.workspaces++;
    for (;;) {
      const deleted = await purgeBatch(deps.db, workspaceId, batch);
      counts.attempts += deleted;
      if (deleted < batch) return;
    }
  });
}

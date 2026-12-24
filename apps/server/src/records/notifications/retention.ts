import type { Actor, Database } from '@kronaut/db';
import { sql } from 'kysely';
import { CRON_TASKS } from '../../infrastructure/jobs/cron-tasks.ts';
import { type SweepDeps, sweepCron } from '../../infrastructure/jobs/workspace-sweep.ts';

export const NOTIFICATION_RETENTION_DAYS = 90;
const WALK = { task: CRON_TASKS.notificationRetention, closed: 'visit' } as const;
const DELETE_BATCH = 10_000;
const SYSTEM: Actor = { kind: 'system' };

async function purgeWorkspace(db: Database, workspaceId: string, batch: number): Promise<number> {
  let total = 0;
  for (;;) {
    const deleted = await db.withTenant(workspaceId, SYSTEM, async (trx) => {
      const result = await trx
        .deleteFrom('notifications')
        .where('workspace_id', '=', workspaceId)
        .where('id', 'in', (eb) =>
          eb
            .selectFrom('notifications')
            .select('id')
            .where('workspace_id', '=', workspaceId)
            .where(
              'created_at',
              '<',
              sql<Date>`now() - make_interval(days => ${NOTIFICATION_RETENTION_DAYS})`,
            )
            .orderBy('id')
            .limit(batch),
        )
        .executeTakeFirst();
      return Number(result.numDeletedRows);
    });
    total += deleted;
    if (deleted < batch) return total;
  }
}

export async function purgeNotifications(
  deps: SweepDeps,
  batch: number = DELETE_BATCH,
): Promise<string> {
  const counts = { workspaces: 0, notifications: 0, failed: 0 };
  return await sweepCron(deps, WALK, counts, async (workspaceId) => {
    counts.workspaces++;
    counts.notifications += await purgeWorkspace(deps.db, workspaceId, batch);
  });
}

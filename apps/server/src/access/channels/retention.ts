import { randomUUID } from 'node:crypto';
import type { Actor, Database } from '@kronaut/db';
import { sql } from 'kysely';
import { CRON_TASKS } from '../../infrastructure/jobs/cron-tasks.ts';
import { type JobDeps, sweepCron } from '../../infrastructure/jobs/workspace-sweep.ts';
import { purgeLapsedData, retentionRules } from './data-retention.ts';

export const DISCONNECTED_CREDENTIAL_DAYS = 30;
const WALK = { task: CRON_TASKS.credentialRetention, closed: 'visit' } as const;
const DELETE_BATCH = 10_000;
const ACCOUNT_BATCH = 100;
const SYSTEM: Actor = { kind: 'system' };

async function purgeWorkspace(db: Database, workspaceId: string, batch: number): Promise<number> {
  let total = 0;
  for (;;) {
    const deleted = await db.withTenant(workspaceId, SYSTEM, async (trx) => {
      const result = await trx
        .deleteFrom('account_credentials')
        .where('workspace_id', '=', workspaceId)
        .where('id', 'in', (eb) =>
          eb
            .selectFrom('account_credentials as c')
            .innerJoin('social_accounts as a', (join) =>
              join
                .onRef('a.workspace_id', '=', 'c.workspace_id')
                .onRef('a.id', '=', 'c.social_account_id'),
            )
            .select('c.id')
            .where('c.workspace_id', '=', workspaceId)
            .where('a.status', '=', 'disconnected')
            .where(
              'a.status_changed_at',
              '<',
              sql<Date>`now() - make_interval(days => ${DISCONNECTED_CREDENTIAL_DAYS})`,
            )
            .orderBy('c.id')
            .limit(batch),
        )
        .executeTakeFirst();
      return Number(result.numDeletedRows);
    });
    total += deleted;
    if (deleted < batch) return total;
  }
}

export async function purgeDisconnectedCredentials(
  deps: Pick<JobDeps, 'db' | 'logger' | 'providers'>,
  batch: number = DELETE_BATCH,
): Promise<string> {
  const { db, providers } = deps;
  const counts = { workspaces: 0, credentials: 0, purgedAccounts: 0, failed: 0 };
  const rules = retentionRules(providers);
  const correlationId = randomUUID();
  return await sweepCron(deps, WALK, counts, async (workspaceId) => {
    counts.workspaces++;
    counts.credentials += await purgeWorkspace(db, workspaceId, batch);
    for (const rule of rules) {
      const purge = { workspaceId, rule, batch: ACCOUNT_BATCH, correlationId };
      counts.purgedAccounts += await purgeLapsedData(db, purge);
    }
  });
}

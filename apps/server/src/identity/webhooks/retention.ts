import type { Actor, Database } from '@kronaut/db';
import { sql } from 'kysely';
import type { Logger } from 'pino';
import { askBroker } from '../../base/broker/ask.ts';
import type { BrokerClient } from '../../base/broker/client.ts';
import { CRON_TASKS } from '../../infrastructure/jobs/cron-tasks.ts';
import { sweepCron } from '../../infrastructure/jobs/workspace-sweep.ts';

export const WEBHOOK_RETENTION_DAYS = 30;
const WALK = { task: CRON_TASKS.webhookRetention, closed: 'visit' } as const;
const DELETE_BATCH = 10_000;
const SYSTEM: Actor = { kind: 'system' };

// Deliveries go with their event (ON DELETE CASCADE); a delivery's retries end within two days of it, unless its
// endpoint waits for a person after a restore.
async function purgeWorkspace(db: Database, workspaceId: string, batch: number): Promise<number> {
  let total = 0;
  for (;;) {
    const deleted = await db.withTenant(workspaceId, SYSTEM, async (trx) => {
      const result = await trx
        .deleteFrom('webhook_events')
        .where('workspace_id', '=', workspaceId)
        .where('id', 'in', (eb) =>
          eb
            .selectFrom('webhook_events')
            .select('id')
            .where('workspace_id', '=', workspaceId)
            .where(
              'occurred_at',
              '<',
              sql<Date>`now() - make_interval(days => ${WEBHOOK_RETENTION_DAYS})`,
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

export async function purgeWebhookEvents(
  deps: { readonly db: Database; readonly logger: Logger; readonly broker: BrokerClient },
  batch: number = DELETE_BATCH,
): Promise<string> {
  const counts = { workspaces: 0, events: 0, shortLinks: 0, failed: 0 };
  return await sweepCron(deps, WALK, counts, async (workspaceId) => {
    counts.workspaces++;
    counts.events += await purgeWorkspace(deps.db, workspaceId, batch);
    const tidied = await askBroker(deps.broker, 'workspace.tidy', { workspaceId });
    counts.shortLinks += tidied.shortLinks;
  });
}

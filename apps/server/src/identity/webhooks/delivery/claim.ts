import type { Actor, Database, SweepRow, TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import { LEASE_SECONDS, MAX_ATTEMPTS } from './schedule.ts';

const SYSTEM: Actor = { kind: 'system' };

export interface Claimed {
  readonly workspaceId: string;
  readonly deliveryId: string;
  readonly endpointId: string;
  readonly attempt: number;
  readonly url: string;
}

function lockDue(trx: TenantDb, row: SweepRow) {
  return trx
    .selectFrom('webhook_deliveries as d')
    .innerJoin('webhook_endpoints as e', (join) =>
      join.onRef('e.workspace_id', '=', 'd.workspace_id').onRef('e.id', '=', 'd.endpoint_id'),
    )
    .select(['d.attempt_count', 'd.endpoint_id', 'e.enabled', 'e.url'])
    .where('d.workspace_id', '=', row.workspaceId)
    .where('d.id', '=', row.id)
    .where('d.state', 'in', ['pending', 'retry_wait', 'delivering'])
    .where(sql<boolean>`d.next_attempt_at <= now()`)
    .where(sql<boolean>`not instance_paused()`)
    .where('e.paused_at', 'is', null)
    .forUpdate('d')
    .skipLocked()
    .executeTakeFirst();
}

async function bury(trx: TenantDb, row: SweepRow, reason: string): Promise<null> {
  await trx
    .updateTable('webhook_deliveries')
    .set({ state: 'dead', last_error: reason, updated_at: sql<Date>`now()` })
    .where('workspace_id', '=', row.workspaceId)
    .where('id', '=', row.id)
    .execute();
  return null;
}

// For a claim whose send never started: the attempt is given back and the delivery is due again at once.
export async function releaseDelivery(db: Database, claimed: Claimed): Promise<void> {
  await db.withTenant(claimed.workspaceId, SYSTEM, (trx) =>
    trx
      .updateTable('webhook_deliveries')
      .set({
        state: claimed.attempt === 1 ? 'pending' : 'retry_wait',
        attempt_count: claimed.attempt - 1,
        next_attempt_at: sql<Date>`now()`,
        updated_at: sql<Date>`now()`,
      })
      .where('workspace_id', '=', claimed.workspaceId)
      .where('id', '=', claimed.deliveryId)
      .where('state', '=', 'delivering')
      .where('attempt_count', '=', claimed.attempt)
      .execute(),
  );
}

// The claim commits before the send and holds the row until next_attempt_at, so a crash mid-send only delays it.
export async function claimDelivery(db: Database, row: SweepRow): Promise<Claimed | null> {
  return await db.withTenant(row.workspaceId, SYSTEM, async (trx) => {
    const due = await lockDue(trx, row);
    if (due === undefined) return null;
    if (!due.enabled) return await bury(trx, row, 'endpoint_disabled');
    if (due.attempt_count >= MAX_ATTEMPTS) return await bury(trx, row, 'interrupted');
    const { attempt_count: attempt } = await trx
      .updateTable('webhook_deliveries')
      .set({
        state: 'delivering',
        attempt_count: sql<number>`attempt_count + 1`,
        next_attempt_at: sql<Date>`now() + make_interval(secs => ${LEASE_SECONDS})`,
        updated_at: sql<Date>`now()`,
      })
      .where('workspace_id', '=', row.workspaceId)
      .where('id', '=', row.id)
      .returning('attempt_count')
      .executeTakeFirstOrThrow();
    return {
      workspaceId: row.workspaceId,
      deliveryId: row.id,
      endpointId: due.endpoint_id,
      attempt,
      url: due.url,
    };
  });
}

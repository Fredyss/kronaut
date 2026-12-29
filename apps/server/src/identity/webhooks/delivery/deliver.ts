import type { Database, SweepRow } from '@kronaut/db';
import type { Logger } from 'pino';
import type { Temporal } from 'temporal-polyfill';
import type { BrokerClient } from '../../../base/broker/client.ts';
import { type Claimed, claimDelivery, releaseDelivery } from './claim.ts';
import { type Finished, finishDelivery, type SendOutcome } from './finish.ts';

export interface DeliveryDeps {
  readonly db: Database;
  readonly broker: BrokerClient;
  readonly logger: Logger;
  readonly now: () => Temporal.Instant;
}

export const BATCH = 200;
const PARALLEL = 8;
const CLAIM_BUDGET_MS = 40_000;

type Counted = Finished | 'skipped' | 'failed' | 'released';
type Sent = SendOutcome | 'stale' | 'not_sent';

// Without an answer the event may have arrived; another try carries the same id, so the receiver can tell.
async function send({ broker }: DeliveryDeps, claimed: Claimed): Promise<Sent> {
  const { workspaceId, deliveryId, attempt } = claimed;
  const reply = await broker.call('webhook.deliver', { workspaceId, deliveryId, attempt });
  if (reply.kind === 'not_started' || reply.kind === 'refused') return 'not_sent';
  if (reply.kind !== 'answer') return { ok: false, status: null, error: 'internal' };
  const { answer } = reply;
  if (answer.kind === 'stale' || answer.kind === 'not_sent') return answer.kind;
  return answer.kind === 'delivered'
    ? { ok: true, status: answer.status }
    : { ok: false, status: answer.status, error: answer.error };
}

async function deliverOne(deps: DeliveryDeps, row: SweepRow): Promise<Counted> {
  const claimed = await claimDelivery(deps.db, row);
  if (claimed === null) return 'skipped';
  const outcome = await send(deps, claimed);
  if (outcome === 'stale' || outcome === 'not_sent') {
    await releaseDelivery(deps.db, claimed);
    return outcome === 'stale' ? 'stale' : 'released';
  }
  if (!outcome.ok) {
    deps.logger.info(
      {
        deliveryId: claimed.deliveryId,
        endpointId: claimed.endpointId,
        attempt: claimed.attempt,
        status: outcome.status,
        code: outcome.error,
      },
      'webhook delivery failed',
    );
  }
  return await finishDelivery(deps, claimed, outcome);
}

// One busy workspace must not fill every lane before the others get a turn.
function byWorkspaceTurns(rows: readonly SweepRow[]): SweepRow[] {
  const queues = new Map<string, SweepRow[]>();
  for (const row of rows)
    queues.set(row.workspaceId, [...(queues.get(row.workspaceId) ?? []), row]);
  const turns: SweepRow[] = [];
  for (let round = 0; turns.length < rows.length; round++) {
    for (const queue of queues.values()) {
      const row = queue[round];
      if (row !== undefined) turns.push(row);
    }
  }
  return turns;
}

// Runs share the job worker with publishing, so a run stops claiming before the next cron tick and never holds more than one slot.
async function inParallel<T>(
  items: readonly T[],
  width: number,
  open: () => boolean,
  run: (item: T) => Promise<void>,
): Promise<void> {
  let next = 0;
  const lane = async (): Promise<void> => {
    while (open()) {
      const item = items[next++];
      if (item === undefined) return;
      await run(item);
    }
  };
  await Promise.all(Array.from({ length: Math.min(width, items.length) }, lane));
}

export async function deliverWebhooks(deps: DeliveryDeps): Promise<string> {
  const { kind } = await deps.broker.call('ping', {});
  if (kind !== 'answer') return JSON.stringify({ broker: 'down' });
  const rows = await deps.db.sweeps.dueWebhookDeliveries(BATCH);
  const counts: Record<Counted, number> = {
    delivered: 0,
    retry: 0,
    dead: 0,
    stale: 0,
    released: 0,
    skipped: 0,
    failed: 0,
  };
  const deadline = deps.now().epochMilliseconds + CLAIM_BUDGET_MS;
  const open = () => counts.released === 0 && deps.now().epochMilliseconds < deadline;
  await inParallel(byWorkspaceTurns(rows), PARALLEL, open, async (row) => {
    try {
      counts[await deliverOne(deps, row)]++;
    } catch (err) {
      counts.failed++;
      deps.logger.error({ err, deliveryId: row.id }, 'webhook delivery could not be recorded');
    }
  });
  return JSON.stringify(counts);
}

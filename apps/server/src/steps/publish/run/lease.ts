import { sql } from 'kysely';
import { SYSTEM } from '../../../access/post-access/lock.ts';
import type { PublishDeps } from '../task.ts';
import type { Claimed } from './claim.ts';

export const LEASE_HEARTBEAT_MS = 30_000;

async function renewLease(deps: PublishDeps, claimed: Claimed): Promise<boolean> {
  const { workspaceId, id } = claimed.job;
  const result = await deps.db.withTenant(workspaceId, SYSTEM, (trx) =>
    trx
      .updateTable('post_destinations')
      .set({ lease_until: sql<Date>`now() + interval '120 seconds'` })
      .where('workspace_id', '=', workspaceId)
      .where('id', '=', id)
      .where('state', '=', 'publishing')
      .where('claimed_attempt_id', '=', claimed.attemptId)
      .executeTakeFirst(),
  );
  return result.numUpdatedRows === 1n;
}

export interface Lease {
  // Aborts once another worker or the reaper has taken the destination.
  readonly lost: AbortSignal;
  stop(): Promise<void>;
}

export function holdLease(deps: PublishDeps, claimed: Claimed): Lease {
  const lost = new AbortController();
  let stopped = false;
  let timer: NodeJS.Timeout | undefined;
  let beating: Promise<void> | null = null;

  const beat = async (): Promise<void> => {
    try {
      if (!(await renewLease(deps, claimed))) lost.abort(new Error('lease lost'));
    } catch (err) {
      deps.logger.warn({ err, destinationId: claimed.job.id }, 'lease renewal failed');
    }
  };
  const schedule = (): void => {
    if (stopped || lost.signal.aborted) return;
    timer = setTimeout(() => {
      beating = beat().finally(() => {
        beating = null;
        schedule();
      });
    }, deps.heartbeatMs);
    timer.unref();
  };
  schedule();

  return {
    lost: lost.signal,
    async stop() {
      stopped = true;
      clearTimeout(timer);
      await beating;
    },
  };
}

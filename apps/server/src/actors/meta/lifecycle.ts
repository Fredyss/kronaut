import type { Actor, Database } from '@kronaut/db';
import type { Task } from 'graphile-worker';
import { sql } from 'kysely';
import type { Logger } from 'pino';
import * as z from 'zod';
import type { BrokerInput } from '../../base/broker/actions.ts';
import { askBroker } from '../../base/broker/ask.ts';
import type { BrokerClient } from '../../base/broker/client.ts';
import { enqueueEmptiedLog, JOBS, LOST_ANSWER_SECONDS } from '../../infrastructure/jobs/jobs.ts';
import { visitWorkspaces } from '../../infrastructure/jobs/workspace-sweep.ts';

const SYSTEM: Actor = { kind: 'system' };

const PayloadSchema = z.object({ requestId: z.uuid() });

export interface MetaLifecycleDeps {
  readonly db: Database;
  readonly broker: BrokerClient;
  readonly logger: Logger;
}

type LifecycleRequest = Omit<BrokerInput<'meta.apply'>, 'workspaceId'>;

async function loadRequest(db: Database, requestId: string): Promise<LifecycleRequest | null> {
  const row = await db.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('meta_lifecycle_requests')
      .select(['id', 'provider', 'kind', 'subject_id'])
      .where('id', '=', requestId)
      .where('completed_at', 'is', null)
      .executeTakeFirst(),
  );
  if (row?.subject_id == null) return null;
  const kind = row.kind === 'deletion' ? 'deletion' : 'deauthorize';
  return { requestId: row.id, provider: row.provider, kind, subjectId: row.subject_id };
}

// The broker counts each workspace afresh, also what an earlier run of this job changed, so the sum is stored whole.
export async function runMetaLifecycle(
  { db, broker, logger }: MetaLifecycleDeps,
  requestId: string,
): Promise<number | null> {
  const request = await loadRequest(db, requestId);
  if (request === null) return null;
  let matched = 0;
  const walk = { task: JOBS.metaLifecycle, closed: 'visit' } as const;
  const failed = await visitWorkspaces({ db, logger }, walk, async (workspaceId) => {
    matched += (await askBroker(broker, 'meta.apply', { ...request, workspaceId })).changed;
  });
  // A workspace whose answer was lost may be emptied all the same, and this may have been the last try.
  if (request.kind === 'deletion' && (matched > 0 || failed > 0)) {
    const delay = failed > 0 ? LOST_ANSWER_SECONDS : 0;
    await db.withActor(SYSTEM, (trx) => enqueueEmptiedLog(trx, requestId, delay));
  }
  if (failed > 0) throw new Error(`a Meta request failed in ${failed} workspaces`);
  const done = await db.withActor(SYSTEM, (trx) =>
    trx
      .updateTable('meta_lifecycle_requests')
      .set({ matched, completed_at: sql<Date>`now()`, subject_id: null })
      .where('id', '=', requestId)
      .where('completed_at', 'is', null)
      .returning('matched')
      .executeTakeFirst(),
  );
  return done?.matched ?? null;
}

export function metaLifecycleTask(deps: MetaLifecycleDeps): Task {
  return async (payload) => {
    const parsed = PayloadSchema.safeParse(payload);
    if (!parsed.success) {
      deps.logger.error('meta lifecycle job payload is invalid');
      return;
    }
    const { requestId } = parsed.data;
    const matched = await runMetaLifecycle(deps, requestId);
    if (matched !== null) deps.logger.info({ requestId, matched }, 'meta lifecycle request done');
  };
}

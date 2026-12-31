import { toDate } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import {
  type DestinationJob,
  enqueuePublish,
  enqueueVerify,
} from '../../infrastructure/jobs/destination-jobs.ts';
import { seedPulls } from '../../records/analytics/seed.ts';
import { type ChainStep, chainStep, liveAtOf, settleChainItems } from './chain-step.ts';
import type { Plan } from './plan.ts';
import { stopWaitingPart } from './stop-waiting.ts';
import {
  auditTransition,
  type DestinationRef,
  type DestinationUpdate,
  transition,
} from './transition.ts';
import { NO_ERROR } from './unfrozen.ts';

export interface PlanContext {
  readonly job: DestinationJob;
  readonly attemptId: string;
  readonly firstPullHours: number | null;
}

function mainPostSet({ confirm, item }: ChainStep): DestinationUpdate {
  if (confirm === undefined || (item !== undefined && item.position !== 0)) return {};
  return {
    remote_id: confirm.remoteId ?? null,
    remote_url: confirm.remoteUrl ?? null,
    published_at: toDate(liveAtOf(confirm)),
  };
}

// A post in doubt keeps the error of its last try, also when a check then ends it as failed: the plan of a check that
// comes too late for another try has no error of its own. A part that turned out live leaves none behind.
function errorSet({ plan, confirm }: ChainStep): DestinationUpdate {
  const { lastError, state } = plan;
  if (lastError !== undefined) {
    return { last_error_code: lastError.code, last_error_message: lastError.message };
  }
  const explains = state === 'verifying' || state === 'unconfirmed' || state === 'failed';
  return explains && confirm === undefined ? {} : NO_ERROR;
}

function destinationSet(step: ChainStep): DestinationUpdate {
  const { plan: planned } = step;
  const set: DestinationUpdate = { lease_until: null, ...mainPostSet(step), ...errorSet(step) };
  if (planned.state === 'published') {
    set.claimed_attempt_id = null;
    set.resolution = planned.resolution ?? 'api';
    if (planned.resolution === 'verified') set.verified_at = sql<Date>`now()`;
  }
  if (planned.reason === 'chain_next' || planned.reason === 'part_waiting') set.attempt_count = 0;
  if (planned.uncounted === true) set.attempt_count = sql`greatest(attempt_count - 1, 0)`;
  if (planned.runAt !== undefined) set.run_at = toDate(planned.runAt);
  if (planned.deadlineAt !== undefined) set.deadline_at = toDate(planned.deadlineAt);
  return set;
}

async function enqueueNext(trx: TenantDb, job: DestinationJob, planned: Plan): Promise<void> {
  if (planned.state === 'retry_wait' && planned.runAt !== undefined) {
    await enqueuePublish(trx, job, planned.runAt);
  }
  if (planned.state === 'verifying' && planned.runAt !== undefined) {
    await enqueueVerify(trx, job, planned.runAt);
  }
}

export async function applyPlan(
  trx: TenantDb,
  context: PlanContext,
  ref: DestinationRef,
  planned: Plan,
): Promise<void> {
  const step = await chainStep(trx, context.job, planned);
  const next = step.plan;
  await transition(trx, ref, { state: next.state, reason: next.reason, set: destinationSet(step) });
  await settleChainItems(trx, context.job, step);
  if (step.confirm !== undefined && context.firstPullHours !== null)
    await seedPulls(trx, ref, context.firstPullHours);
  if (step.hold) return;
  if (next.reason === 'part_waiting') {
    const waiting = { ...ref, version: ref.version + 1 };
    if (await stopWaitingPart(trx, waiting, context.attemptId)) return;
  }
  await auditTransition(trx, ref, next, context.attemptId);
  await enqueueNext(trx, context.job, next);
}

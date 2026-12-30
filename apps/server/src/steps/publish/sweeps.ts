import type { SweepRow, TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import { Temporal } from 'temporal-polyfill';
import { lockPost, SYSTEM } from '../../access/post-access/lock.ts';
import { ensurePublishJob, ensureVerifyJob } from '../../infrastructure/jobs/destination-jobs.ts';
import { firstPullHours } from '../../records/analytics/seed.ts';
import { selectSends } from '../../records/sends/read.ts';
import { applyPlan } from './apply.ts';
import { stopReason } from './cancel.ts';
import { currentItem, hasLateLimit, selectItems } from './chain.ts';
import { LOST, nextState, type SendView, sentByAttempt } from './next-state.ts';
import type { Plan } from './plan.ts';
import type { PublishDeps } from './task.ts';
import { type DestinationRef, holdAfterRestore } from './transition.ts';

export type SweepDeps = Pick<PublishDeps, 'db' | 'logger' | 'now' | 'providers' | 'randomInt'>;

const SWEEP_LIMIT = 500;
const WAITING = ['scheduled', 'retry_wait'];

async function lockDestination(trx: TenantDb, row: SweepRow) {
  const { workspaceId, id } = row;
  const head = await trx
    .selectFrom('post_destinations')
    .select('post_id')
    .where('workspace_id', '=', workspaceId)
    .where('id', '=', id)
    .executeTakeFirst();
  if (head === undefined) return undefined;
  if ((await lockPost(trx, workspaceId, head.post_id)) === undefined) return undefined;
  const dest = await trx
    .selectFrom('post_destinations')
    .select([
      'state',
      'version',
      'social_account_id',
      'provider',
      'publish_type',
      'content_hash',
      'frozen_at',
      'resend_send_id',
      'frozen_post_version',
      'attempt_count',
      'deadline_at',
      'claimed_attempt_id',
      'cancel_requested_at',
      'run_at',
      'restore_held',
      sql<boolean>`run_at <= now()`.as('due'),
      sql<boolean>`lease_until < now() - interval '30 seconds'`.as('expired'),
      sql<boolean>`instance_paused()`.as('paused'),
    ])
    .where('workspace_id', '=', workspaceId)
    .where('id', '=', id)
    .forUpdate()
    .executeTakeFirst();
  if (dest === undefined) return undefined;
  const ref: DestinationRef = {
    workspaceId,
    id,
    postId: head.post_id,
    postVersion: dest.frozen_post_version,
    socialAccountId: dest.social_account_id,
    version: dest.version,
  };
  return { ref, dest };
}

type Locked = NonNullable<Awaited<ReturnType<typeof lockDestination>>>;

async function sweepRows<T>(
  deps: SweepDeps,
  task: string,
  rows: readonly SweepRow[],
  handle: (trx: TenantDb, locked: Locked) => Promise<T | undefined>,
): Promise<T[]> {
  const handled: T[] = [];
  for (const row of rows) {
    try {
      const result = await deps.db.withTenant(row.workspaceId, SYSTEM, async (trx) => {
        const locked = await lockDestination(trx, row);
        return locked === undefined ? undefined : await handle(trx, locked);
      });
      if (result !== undefined) handled.push(result);
    } catch (err) {
      deps.logger.error({ err, task, destinationId: row.id }, 'sweep failed for a destination');
    }
  }
  return handled;
}

async function quarantine(deps: SweepDeps): Promise<number> {
  const rows = await deps.db.sweeps.quarantineDestinations(SWEEP_LIMIT);
  const blocked = await sweepRows(deps, 'publish_due_sweep', rows, async (trx, { ref, dest }) => {
    if (!WAITING.includes(dest.state) || dest.due !== true || dest.paused !== true) {
      return undefined;
    }
    await holdAfterRestore(trx, ref);
    return true;
  });
  if (blocked.length > 0) {
    deps.logger.error(
      { count: blocked.length },
      'destinations blocked by restore quarantine; the operator must release the instance',
    );
  }
  return blocked.length;
}

async function enqueueDue(deps: SweepDeps): Promise<number> {
  const rows = await deps.db.sweeps.dueDestinations(SWEEP_LIMIT);
  const enqueued = await sweepRows(deps, 'publish_due_sweep', rows, async (trx, { ref, dest }) => {
    if (!WAITING.includes(dest.state) || dest.due !== true || dest.paused === true) {
      return undefined;
    }
    if (dest.restore_held) {
      await holdAfterRestore(trx, ref);
      return undefined;
    }
    await ensurePublishJob(trx, { workspaceId: ref.workspaceId, id: ref.id });
    return true;
  });
  return enqueued.length;
}

export async function sweepDue(deps: SweepDeps): Promise<string> {
  const quarantined = await quarantine(deps);
  const enqueued = await enqueueDue(deps);
  return `quarantined=${quarantined} enqueued=${enqueued}`;
}

type Reaped = 'retry' | 'verifying' | 'published' | 'failed' | 'canceled' | 'held';

const REAPED: Partial<Record<Plan['state'], Reaped>> = {
  retry_wait: 'retry',
  verifying: 'verifying',
  published: 'published',
  canceled: 'canceled',
};

async function planOf(
  deps: SweepDeps,
  trx: TenantDb,
  { ref, dest }: Locked,
  attemptId: string,
): Promise<{ readonly plan: Plan; readonly sent: boolean }> {
  const job = { workspaceId: ref.workspaceId, id: ref.id };
  const items = await selectItems(trx, job);
  const part = await selectSends(trx, { workspaceId: ref.workspaceId, destinationId: ref.id })
    .where('position', '=', currentItem(items)?.position ?? 0)
    .executeTakeFirst();
  const view: SendView = { part, target: dest, attemptId, answer: LOST };
  const deadline =
    dest.deadline_at === null || !hasLateLimit(items) ? null : dest.deadline_at.getTime();
  const plan = nextState(view, {
    attemptCount: dest.attempt_count,
    counted: true,
    deadlineAt: deadline === null ? null : Temporal.Instant.fromEpochMilliseconds(deadline),
    now: deps.now(),
    random: deps.randomInt,
    asyncElapsedMs: null,
    asyncGiveUpAfterMs: null,
    channelBlock: null,
    cancelRequested: dest.cancel_requested_at !== null,
  });
  return { plan, sent: sentByAttempt(view) };
}

// A part that may be live keeps its attempt open, so that a worker which is only slow can still close it.
async function closeAttempt(trx: TenantDb, ref: DestinationRef, attemptId: string, plan: Plan) {
  if (plan.state === 'verifying') return;
  await trx
    .updateTable('publish_attempts')
    .set({ outcome: plan.outcome, finished_at: sql<Date>`now()` })
    .where('workspace_id', '=', ref.workspaceId)
    .where('id', '=', attemptId)
    .where('finished_at', 'is', null)
    .execute();
}

async function reap(deps: SweepDeps, trx: TenantDb, locked: Locked): Promise<Reaped | undefined> {
  const { ref, dest } = locked;
  if (dest.state !== 'publishing' || dest.expired !== true || dest.paused === true) {
    return undefined;
  }
  const attemptId = dest.claimed_attempt_id;
  if (attemptId === null || dest.deadline_at === null) {
    throw new Error('a publishing destination has no claimed attempt or deadline');
  }
  const { plan, sent } = await planOf(deps, trx, locked, attemptId);
  await closeAttempt(trx, ref, attemptId, plan);
  if (dest.restore_held && (!sent || plan.state === 'retry_wait')) {
    await holdAfterRestore(trx, ref, attemptId);
    return 'held';
  }
  const stops = !sent && dest.cancel_requested_at !== null;
  const manifest = deps.providers.get(dest.provider)?.manifest;
  const context = {
    job: { workspaceId: ref.workspaceId, id: ref.id },
    attemptId,
    firstPullHours: manifest === undefined ? null : firstPullHours(manifest, dest.publish_type),
  };
  const applied: Plan = stops
    ? {
        state: 'canceled',
        reason: await stopReason(trx, ref.workspaceId),
        outcome: plan.outcome,
      }
    : plan;
  await applyPlan(trx, context, ref, applied);
  return REAPED[applied.state] ?? 'failed';
}

export async function reapLeases(deps: SweepDeps): Promise<string> {
  const rows = await deps.db.sweeps.expiredLeases(SWEEP_LIMIT);
  const reaped = await sweepRows(deps, 'publish_lease_reaper', rows, (trx, locked) =>
    reap(deps, trx, locked),
  );
  const count = (kind: string) => reaped.filter((result) => result === kind).length;
  return `retry=${count('retry')} verifying=${count('verifying')} published=${count('published')} failed=${count('failed')} canceled=${count('canceled')} held=${count('held')}`;
}

export async function reconcile(deps: SweepDeps): Promise<string> {
  const rows = await deps.db.sweeps.verifyingDestinations(SWEEP_LIMIT);
  const ensured = await sweepRows(deps, 'publish_reconcile', rows, async (trx, { ref, dest }) => {
    if (dest.state !== 'verifying' || dest.paused === true) return undefined;
    const now = deps.now();
    const runAt =
      dest.run_at === null || dest.run_at.getTime() < now.epochMilliseconds
        ? now
        : Temporal.Instant.fromEpochMilliseconds(dest.run_at.getTime());
    await ensureVerifyJob(trx, { workspaceId: ref.workspaceId, id: ref.id }, runAt);
    return true;
  });
  return `ensured=${ensured.length}`;
}

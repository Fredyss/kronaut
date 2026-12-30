import { toDate } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import type { Task } from 'graphile-worker';
import { sql } from 'kysely';
import * as z from 'zod';
import { lockPost, SYSTEM } from '../../../access/post-access/lock.ts';
import {
  type DestinationJob,
  enqueueVerify,
} from '../../../infrastructure/jobs/destination-jobs.ts';
import type { SendRow } from '../../../records/sends/read.ts';
import { applyPlan } from '../apply.ts';
import { jsonb } from '../chain.ts';
import type { PublishDeps } from '../task.ts';
import { attemptOutcome, factsOf, recordedPlan, settlement } from './verify-decision.ts';
import { partAt, prepareIn } from './verify-lookup.ts';
import type { Checked, VerifyRun } from './verify-run.ts';

const PayloadSchema = z.object({ workspaceId: z.uuid(), id: z.uuid() });

async function finishCheck(
  trx: TenantDb,
  run: VerifyRun,
  checked: Checked,
  part: SendRow | undefined,
): Promise<boolean> {
  const found = part?.state === 'confirmed' ? part : undefined;
  const failed = checked.kind === 'unclear' ? checked : undefined;
  const finished = await trx
    .updateTable('publish_attempts')
    .set({
      outcome: attemptOutcome(part),
      finished_at: sql<Date>`now()`,
      error_code: failed?.code ?? null,
      error_message: failed?.message ?? null,
      remote_id: found?.remote_id ?? null,
      remote_url: found?.remote_url ?? null,
      anchor: found === undefined || found.anchor === null ? null : jsonb(found.anchor),
    })
    .where('workspace_id', '=', run.ref.workspaceId)
    .where('id', '=', run.context.attemptId)
    .where('finished_at', 'is', null)
    .executeTakeFirst();
  return finished.numUpdatedRows === 1n;
}

function lockForSettling(trx: TenantDb, { workspaceId, id }: VerifyRun['ref']) {
  return trx
    .selectFrom('post_destinations')
    .select(['state', 'version', sql<boolean>`instance_paused()`.as('paused')])
    .select([
      'social_account_id',
      'provider',
      'publish_type',
      'content_hash',
      'frozen_at',
      'resend_send_id',
    ])
    .where('workspace_id', '=', workspaceId)
    .where('id', '=', id)
    .forUpdate()
    .executeTakeFirst();
}

async function settleIn(
  deps: PublishDeps,
  trx: TenantDb,
  run: VerifyRun,
  checked: Checked,
): Promise<void> {
  const { workspaceId, id } = run.ref;
  await lockPost(trx, workspaceId, run.ref.postId);
  const dest = await lockForSettling(trx, run.ref);
  const part = await partAt(trx, run.context.job, run.position);
  if (!(await finishCheck(trx, run, checked, part))) return;
  if (
    dest === undefined ||
    dest.state !== 'verifying' ||
    dest.version !== run.ref.version ||
    dest.paused
  ) {
    return;
  }

  const clock = { now: deps.now(), random: deps.randomInt };
  const recorded = recordedPlan(
    { part, target: dest, attemptId: run.claimedAttemptId },
    factsOf(run, clock.now, clock.random),
  );
  const settled = settlement(run, checked, recorded, clock);
  if (settled.kind === 'apply') {
    await applyPlan(trx, run.context, run.ref, settled.plan);
    return;
  }
  await trx
    .updateTable('post_destinations')
    .set({ run_at: toDate(settled.next) })
    .where('workspace_id', '=', workspaceId)
    .where('id', '=', id)
    .where('version', '=', run.ref.version)
    .execute();
  await enqueueVerify(trx, run.context.job, settled.next);
}

export async function runVerify(deps: PublishDeps, job: DestinationJob): Promise<void> {
  const prepared = await deps.db.withTenant(job.workspaceId, SYSTEM, (trx) =>
    prepareIn(deps, trx, job),
  );
  if (prepared.kind !== 'run') return;
  const { run } = prepared;
  const outcome = await deps.broker.call('publish.check', {
    workspaceId: job.workspaceId,
    destinationId: job.id,
    position: run.position,
    poll: run.poll,
  });
  const checked: Checked = outcome.kind === 'answer' ? outcome.answer : { kind: 'lost' };
  await deps.db.withTenant(job.workspaceId, SYSTEM, (trx) => settleIn(deps, trx, run, checked));
}

export function verifyTask(deps: PublishDeps): Task {
  return async (payload) => {
    const parsed = PayloadSchema.safeParse(payload);
    if (!parsed.success) {
      deps.logger.error('verify job payload is invalid');
      return;
    }
    try {
      await runVerify(deps, parsed.data);
    } catch (err) {
      deps.logger.error({ err, destinationId: parsed.data.id }, 'verify job failed');
      throw err;
    }
  };
}

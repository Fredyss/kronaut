import { toDate } from '@kronaut/core';
import { connectionWaitExpired, type TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import type { Temporal } from 'temporal-polyfill';
import { lockPost, SYSTEM } from '../../access/post-access/lock.ts';
import { selectSends } from '../../records/sends/read.ts';
import type { SendTarget } from '../../records/sends/standing.ts';
import { accountBlockOf } from './account-block.ts';
import { applyPlan } from './apply.ts';
import { stopReason } from './cancel.ts';
import { jsonb } from './chain.ts';
import { type Answered, nextState, type SendView, sentByAttempt } from './next-state.ts';
import type { Plan } from './plan.ts';
import type { Claimed } from './run/claim.ts';
import type { PublishDeps } from './task.ts';
import type { DestinationRef } from './transition.ts';

const FINALIZE_TRIES = 3;
const RETRYABLE_SQLSTATES: ReadonlySet<string> = new Set(['40P01', '40001']);

interface LockedRow {
  readonly state: string;
  readonly claimed_attempt_id: string | null;
}

function attemptsOf(trx: TenantDb, claimed: Claimed) {
  const { workspaceId, id } = claimed.job;
  return trx
    .selectFrom('publish_attempts')
    .select('finished_at')
    .where('workspace_id', '=', workspaceId)
    .where('destination_id', '=', id)
    .where((eb) =>
      claimed.position === 0
        ? eb.or([eb('item_position', '=', 0), eb('item_position', 'is', null)])
        : eb('item_position', '=', claimed.position),
    );
}

// From the first time the network said that it is still processing. The wait and the upload before that don't count.
async function asyncElapsedMs(
  trx: TenantDb,
  claimed: Claimed,
  now: Temporal.Instant,
): Promise<number | null> {
  const counted = await attemptsOf(trx, claimed)
    .where('counted', '=', true)
    .orderBy('attempt_no', 'desc')
    .limit(1)
    .executeTakeFirst();
  const row =
    counted ?? (await attemptsOf(trx, claimed).orderBy('attempt_no').limit(1).executeTakeFirst());
  if (row === undefined) return null;
  return row.finished_at === null ? 0 : now.epochMilliseconds - row.finished_at.getTime();
}

// A closed workspace stops its posts without a member's cancel, and a refused step says only that it was canceled.
async function honourCancel(
  trx: TenantDb,
  workspaceId: string,
  planned: Plan,
  requested: boolean,
): Promise<Plan> {
  const stops =
    planned.state === 'canceled' ||
    (requested && planned.state !== 'published' && planned.state !== 'verifying');
  if (!stops) return planned;
  return {
    state: 'canceled',
    reason: await stopReason(trx, workspaceId),
    outcome: planned.outcome,
  };
}

async function channelBlock(trx: TenantDb, workspaceId: string, accountId: string) {
  const { status } = await trx
    .selectFrom('social_accounts')
    .select('status')
    .where('workspace_id', '=', workspaceId)
    .where('id', '=', accountId)
    .executeTakeFirstOrThrow();
  return accountBlockOf(status);
}

async function planFor(
  deps: PublishDeps,
  trx: TenantDb,
  claimed: Claimed,
  { view, requested }: { readonly view: SendView; readonly requested: boolean },
): Promise<Plan> {
  const now = deps.now();
  const giveUpAfterMs = claimed.postType.async?.giveUpAfterMs ?? null;
  const pending = view.answer.kind === 'pending' && giveUpAfterMs !== null;
  return nextState(view, {
    attemptCount: claimed.attemptCount,
    counted: claimed.counted,
    deadlineAt: claimed.deadlineAt,
    now,
    random: deps.randomInt,
    asyncElapsedMs: pending ? await asyncElapsedMs(trx, claimed, now) : null,
    asyncGiveUpAfterMs: giveUpAfterMs,
    cancelRequested: requested,
    channelBlock: await channelBlock(trx, claimed.job.workspaceId, view.target.social_account_id),
  });
}

async function recordAttempt(trx: TenantDb, claimed: Claimed, planned: Plan): Promise<void> {
  await trx
    .updateTable('publish_attempts')
    .set({
      outcome: planned.outcome,
      ...(planned.uncounted === true ? { counted: false } : {}),
      finished_at: sql<Date>`now()`,
      error_code: planned.errorCode ?? null,
      error_message: planned.errorMessage ?? null,
      http_status: null,
      provider_request_id: null,
      retry_after: planned.retryAfter === undefined ? null : toDate(planned.retryAfter),
      remote_id: planned.remoteId ?? null,
      remote_url: planned.remoteUrl ?? null,
      anchor: planned.anchor === undefined ? null : jsonb(planned.anchor),
    })
    .where('workspace_id', '=', claimed.job.workspaceId)
    .where('id', '=', claimed.attemptId)
    .where('finished_at', 'is', null)
    .execute();
}

function movedOn(deps: PublishDeps, claimed: Claimed, dest: LockedRow, planned: Plan): boolean {
  const late =
    planned.state === 'published' && (dest.state === 'verifying' || dest.state === 'unconfirmed');
  if (dest.claimed_attempt_id === claimed.attemptId && (dest.state === 'publishing' || late)) {
    return false;
  }
  if (planned.state === 'published' && dest.state !== 'published') {
    deps.logger.error(
      { destinationId: claimed.job.id, attemptId: claimed.attemptId, remoteId: planned.remoteId },
      'a late publish arrived after the destination moved on',
    );
  }
  return true;
}

function lockForResult(trx: TenantDb, { workspaceId, id }: Claimed['job']) {
  return trx
    .selectFrom('post_destinations')
    .select(['state', 'claimed_attempt_id', 'version', 'cancel_requested_at'])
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

async function viewOf(
  trx: TenantDb,
  claimed: Claimed,
  target: SendTarget,
  answer: Answered,
): Promise<SendView> {
  const { workspaceId, id: destinationId } = claimed.job;
  const part = await selectSends(trx, { workspaceId, destinationId })
    .where('position', '=', claimed.position)
    .executeTakeFirst();
  return { part, target, attemptId: claimed.attemptId, answer };
}

async function finalizeIn(
  deps: PublishDeps,
  claimed: Claimed,
  answer: Answered,
  trx: TenantDb,
): Promise<void> {
  const { workspaceId, id } = claimed.job;
  await lockPost(trx, workspaceId, claimed.postId);
  const dest = await lockForResult(trx, claimed.job);
  // The post was deleted meanwhile, and its attempts with it. What was sent stays in the send record.
  if (dest === undefined) return;
  const view = await viewOf(trx, claimed, dest, answer);
  const asked = dest.cancel_requested_at !== null;
  const planned = await planFor(deps, trx, claimed, { view, requested: asked });
  await recordAttempt(trx, claimed, planned);

  if (movedOn(deps, claimed, dest, planned)) return;
  const ref: DestinationRef = {
    workspaceId,
    id,
    postId: claimed.postId,
    postVersion: claimed.postVersion,
    socialAccountId: claimed.socialAccountId,
    version: dest.version,
  };
  const requested = asked && !sentByAttempt(view);
  await applyPlan(trx, claimed, ref, await honourCancel(trx, workspaceId, planned, requested));
}

// A refused public step was never sent; closing the attempt keeps ux_attempt_open free for the next claim.
export async function closeAttempt(deps: PublishDeps, claimed: Claimed): Promise<void> {
  await deps.db.withTenant(claimed.job.workspaceId, SYSTEM, (trx) =>
    trx
      .updateTable('publish_attempts')
      .set({ outcome: 'retry_not_sent', finished_at: sql<Date>`now()` })
      .where('workspace_id', '=', claimed.job.workspaceId)
      .where('id', '=', claimed.attemptId)
      .where('finished_at', 'is', null)
      .execute(),
  );
}

function sqlState(err: unknown): string | undefined {
  if (typeof err !== 'object' || err === null) return undefined;
  const code: unknown = (err as { code?: unknown }).code;
  return typeof code === 'string' ? code : undefined;
}

export async function finalize(
  deps: PublishDeps,
  claimed: Claimed,
  answer: Answered,
): Promise<void> {
  for (let tries = 1; ; tries++) {
    try {
      await deps.db.withTenant(claimed.job.workspaceId, SYSTEM, (trx) =>
        finalizeIn(deps, claimed, answer, trx),
      );
      return;
    } catch (err) {
      const state = sqlState(err);
      const retryable =
        connectionWaitExpired(err) || (state !== undefined && RETRYABLE_SQLSTATES.has(state));
      if (tries >= FINALIZE_TRIES || !retryable) throw err;
      deps.logger.warn({ destinationId: claimed.job.id, sqlState: state }, 'finalize retried');
    }
  }
}

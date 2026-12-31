import { randomUUID } from 'node:crypto';
import type { PostTypeSpec } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import type { Temporal } from 'temporal-polyfill';
import { lockPost } from '../../../access/post-access/lock.ts';
import { PROVIDER_EGRESS, type ProviderEntry } from '../../../base/providers/providers.ts';
import type { DestinationJob } from '../../../infrastructure/jobs/destination-jobs.ts';
import { firstPullHours } from '../../../records/analytics/seed.ts';
import { type SendRow, selectSends } from '../../../records/sends/read.ts';
import { applyPlan, type PlanContext } from '../apply.ts';
import { currentItem, hasLateLimit, selectItems } from '../chain.ts';
import type { PublishDeps } from '../task.ts';
import type { DestinationRef } from '../transition.ts';
import { factsOf, recordedPlan } from './verify-decision.ts';
import { instant, unconfirmedReason, type VerifyPrepared, type VerifyRun } from './verify-run.ts';

const IN_FLIGHT_SECONDS = PROVIDER_EGRESS.timeoutMs / 1000 + 30;

// How long a silent broker is asked whether the run is over, on a network that can't be asked itself.
const UNANSWERED_MS = 600_000;

const DONE: VerifyPrepared = { kind: 'done' };

function selectVerifying(trx: TenantDb, job: DestinationJob) {
  return trx
    .selectFrom('post_destinations')
    .select([
      'state',
      'state_reason',
      'version',
      'provider',
      'publish_type',
      'social_account_id',
      'frozen_post_version',
      'attempt_count',
      'deadline_at',
      'claimed_attempt_id',
      'content_hash',
      'frozen_at',
      'resend_send_id',
      sql<boolean>`run_at is null or run_at <= now()`.as('due'),
      sql<boolean>`instance_paused()`.as('paused'),
    ])
    .where('workspace_id', '=', job.workspaceId)
    .where('id', '=', job.id)
    .forUpdate()
    .executeTakeFirst();
}

type VerifyRow = NonNullable<Awaited<ReturnType<typeof selectVerifying>>>;

interface Verifying {
  readonly postId: string;
  readonly dest: VerifyRow;
  readonly claimedAttemptId: string;
  readonly postVersion: number;
  readonly position: number;
  readonly deadlineAt: Temporal.Instant | null;
}

interface VerifyScope extends Verifying {
  readonly deps: PublishDeps;
  readonly trx: TenantDb;
  readonly job: DestinationJob;
  readonly ref: DestinationRef;
  readonly context: PlanContext;
  readonly part: SendRow | undefined;
}

async function lockVerifying(trx: TenantDb, job: DestinationJob): Promise<Verifying | undefined> {
  const head = await trx
    .selectFrom('post_destinations')
    .select('post_id')
    .where('workspace_id', '=', job.workspaceId)
    .where('id', '=', job.id)
    .executeTakeFirst();
  if (head === undefined) return undefined;
  if ((await lockPost(trx, job.workspaceId, head.post_id)) === undefined) return undefined;
  const dest = await selectVerifying(trx, job);
  if (dest === undefined || dest.state !== 'verifying' || dest.due !== true) return undefined;
  if (dest.paused) return undefined;
  const { claimed_attempt_id: claimedAttemptId, frozen_post_version: postVersion } = dest;
  if (claimedAttemptId === null || postVersion === null || dest.deadline_at === null) {
    throw new Error('a verifying destination has no claimed attempt, revision or deadline');
  }
  const inFlight = await trx
    .selectFrom('publish_attempts')
    .select('id')
    .where('workspace_id', '=', job.workspaceId)
    .where('destination_id', '=', job.id)
    .where('kind', '=', 'verify')
    .where('finished_at', 'is', null)
    .where('started_at', '>', sql<Date>`now() - make_interval(secs => ${IN_FLIGHT_SECONDS})`)
    .executeTakeFirst();
  if (inFlight !== undefined) return undefined;
  const items = await selectItems(trx, job);
  return {
    postId: head.post_id,
    dest,
    claimedAttemptId,
    postVersion,
    position: currentItem(items)?.position ?? 0,
    deadlineAt: hasLateLimit(items) ? instant(dest.deadline_at) : null,
  };
}

export function partAt(trx: TenantDb, job: DestinationJob, position: number) {
  return selectSends(trx, { workspaceId: job.workspaceId, destinationId: job.id })
    .where('position', '=', position)
    .executeTakeFirst();
}

async function loadScope(
  deps: PublishDeps,
  trx: TenantDb,
  job: DestinationJob,
  verifying: Verifying,
): Promise<VerifyScope> {
  const { dest, claimedAttemptId } = verifying;
  const ref: DestinationRef = {
    workspaceId: job.workspaceId,
    id: job.id,
    postId: verifying.postId,
    postVersion: verifying.postVersion,
    socialAccountId: dest.social_account_id,
    version: dest.version,
  };
  const manifest = deps.providers.get(dest.provider)?.manifest;
  const context: PlanContext = {
    job,
    attemptId: claimedAttemptId,
    firstPullHours: manifest === undefined ? null : firstPullHours(manifest, dest.publish_type),
  };
  const part = await partAt(trx, job, verifying.position);
  return { ...verifying, deps, trx, job, ref, context, part };
}

async function settleRecorded(scope: VerifyScope): Promise<boolean> {
  const { claimedAttemptId, deadlineAt, deps, dest, part } = scope;
  const facts = factsOf(
    { attemptCount: dest.attempt_count, deadlineAt },
    deps.now(),
    deps.randomInt,
  );
  const checked = { part, target: dest, attemptId: claimedAttemptId };
  const recorded = recordedPlan(checked, facts);
  if (recorded === null) return false;
  await applyPlan(scope.trx, scope.context, scope.ref, recorded);
  return true;
}

async function openCheck(scope: VerifyScope) {
  const { deps, trx, job } = scope;
  const last = await trx
    .selectFrom('publish_attempts')
    .select((eb) => [
      eb.fn.max('attempt_no').as('n'),
      eb.fn.countAll<string>().filterWhere('kind', '=', 'verify').as('checks'),
    ])
    .where('workspace_id', '=', job.workspaceId)
    .where('destination_id', '=', job.id)
    .executeTakeFirst();
  const verifyAttemptId = randomUUID();
  await trx
    .insertInto('publish_attempts')
    .values({
      workspace_id: job.workspaceId,
      id: verifyAttemptId,
      destination_id: job.id,
      attempt_no: (last?.n ?? 0) + 1,
      kind: 'verify',
      worker_id: deps.workerId,
      post_version: scope.postVersion,
      counted: false,
      item_position: scope.position,
    })
    .execute();
  return { verifyAttemptId, checks: Number(last?.checks ?? 0) + 1 };
}

function windowMsOf(entry: ProviderEntry | undefined, poll: boolean, spec?: PostTypeSpec): number {
  if (entry === undefined) return 0;
  const { mode, windowMs } = entry.manifest.verify;
  if (mode === 'none' && !poll) return UNANSWERED_MS;
  return poll ? (spec?.async?.giveUpAfterMs ?? windowMs) : windowMs;
}

// When the network said that it is processing the upload. The time to process counts from there, however long the upload
// took.
async function acceptedAt({ trx, job, claimedAttemptId }: VerifyScope): Promise<Date | null> {
  const attempt = await trx
    .selectFrom('publish_attempts')
    .select('finished_at')
    .where('workspace_id', '=', job.workspaceId)
    .where('id', '=', claimedAttemptId)
    .where('outcome', '=', 'unconfirmed')
    .executeTakeFirst();
  return attempt?.finished_at ?? null;
}

async function runOf(
  scope: VerifyScope,
  entry: ProviderEntry | undefined,
  poll: boolean,
): Promise<VerifyRun> {
  const { dest, deps, part } = scope;
  const { verifyAttemptId, checks } = await openCheck(scope);
  const postType = entry?.manifest.postTypes.find((spec) => spec.id === dest.publish_type);
  const sentAt = (poll ? await acceptedAt(scope) : null) ?? part?.opened_at ?? null;
  const windowStart = sentAt === null ? deps.now() : instant(sentAt);
  return {
    ref: scope.ref,
    context: { ...scope.context, attemptId: verifyAttemptId },
    claimedAttemptId: scope.claimedAttemptId,
    position: scope.position,
    attemptCount: dest.attempt_count,
    deadlineAt: scope.deadlineAt,
    poll,
    checks,
    windowEnd: windowStart.add({ milliseconds: windowMsOf(entry, poll, postType) }),
    unverifiable:
      !poll && entry?.manifest.verify.mode === 'none' ? unconfirmedReason(dest.state_reason) : null,
  };
}

export async function prepareIn(
  deps: PublishDeps,
  trx: TenantDb,
  job: DestinationJob,
): Promise<VerifyPrepared> {
  const verifying = await lockVerifying(trx, job);
  if (verifying === undefined) return DONE;
  const scope = await loadScope(deps, trx, job, verifying);
  await trx
    .updateTable('publish_attempts')
    .set({ outcome: 'interrupted', finished_at: sql<Date>`now()` })
    .where('workspace_id', '=', job.workspaceId)
    .where('destination_id', '=', job.id)
    .where('finished_at', 'is', null)
    .execute();
  if (await settleRecorded(scope)) return DONE;

  const { dest } = verifying;
  const entry = deps.providers.get(dest.provider);
  const poll = dest.state_reason === 'provider_processing' && entry?.runtime.poll !== undefined;
  return { kind: 'run', run: await runOf(scope, entry, poll) };
}

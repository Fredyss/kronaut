import type { DestinationState } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { type AuditActor, writeDestinationAudit } from '../../access/audit/write.ts';
import type { RequestContext } from '../../base/http/request.ts';
import { dequeuePublish } from '../../infrastructure/jobs/destination-jobs.ts';
import { postPolicy } from '../../policy/approval-policy/policy.ts';
import { APPROVAL_UNBOUND } from '../../policy/approval-policy/scheduling-permission/bindings.ts';
import { standingParties } from '../../policy/approval-policy/scheduling-permission/standing.ts';
import { notifyStanding } from '../../records/notifications/write.ts';
import { failRefusedItem } from './chain-step.ts';
import { liveDestinations } from './live.ts';
import {
  announceTransition,
  auditTransition,
  type DestinationRef,
  transition,
} from './transition.ts';
import { UNFROZEN } from './unfrozen.ts';

export interface CoverDestination {
  readonly ref: DestinationRef;
  readonly provider: string;
  readonly standingId: string;
  readonly waited: string | null;
}

export type CoverCause =
  | {
      readonly kind: 'ended';
      readonly ctx: Pick<RequestContext, 'requestId'>;
      readonly actor: AuditActor;
      readonly correlationId: string;
    }
  | {
      readonly kind: 'claim';
      readonly mainConfirmed: boolean;
      readonly attemptId: string | null;
    };

const BLOCKED = { state: 'blocked', reason: 'policy_denied' } as const;
const VOIDED = { state: 'draft', reason: 'approval_voided' } as const;
const ACTION = { blocked: 'destination.blocked', draft: 'destination.approval_voided' } as const;
const VOIDED_RESET = { ended: UNFROZEN, claim: APPROVAL_UNBOUND } as const;

// The claim only sees scheduled or retrying rows, so it reads its own main item; items go out in order.
async function isLive(trx: TenantDb, ref: DestinationRef, cause: CoverCause): Promise<boolean> {
  if (cause.kind === 'claim') return cause.mainConfirmed;
  return (await liveDestinations(trx, ref.workspaceId, [ref.id])).has(ref.id);
}

async function recordEnd(
  trx: TenantDb,
  destination: CoverDestination,
  change: (typeof BLOCKED | typeof VOIDED) & { readonly told: readonly string[] },
  cause: CoverCause,
): Promise<void> {
  const { ref, standingId } = destination;
  if (cause.kind === 'claim') {
    await auditTransition(trx, ref, { ...change, lost: { standingId } }, cause.attemptId);
    return;
  }
  await dequeuePublish(trx, ref.id);
  await writeDestinationAudit(trx, {
    ctx: cause.ctx,
    actor: cause.actor,
    post: { workspaceId: ref.workspaceId, postId: ref.postId },
    row: { id: ref.id, social_account_id: ref.socialAccountId },
    action: ACTION[change.state],
    postVersion: ref.postVersion,
    errorCode: change.reason,
    correlationId: cause.correlationId,
    args: { approval_source: 'standing', standing_approval_id: standingId },
    ...(cause.actor.actor_kind === 'system'
      ? {}
      : { policy: await postPolicy(trx, ref.workspaceId, ref.postId) }),
  });
  if (change.state === 'blocked') await announceTransition(trx, ref, change, null);
}

// A destination with a live item stops as blocked (ADR-0085): a draft would hide what is public.
export async function endDestinationCover(
  trx: TenantDb,
  destination: CoverDestination,
  cause: CoverCause,
): Promise<DestinationState> {
  const { ref, standingId } = destination;
  const parties = await standingParties(trx, ref.workspaceId, standingId);
  const told = [parties.granterId, parties.sponsorId];
  const live = await isLive(trx, ref, cause);
  const change = live ? BLOCKED : VOIDED;
  await transition(trx, ref, { ...change, set: live ? {} : VOIDED_RESET[cause.kind] });
  if (live) await failRefusedItem(trx, ref, destination.waited);
  await recordEnd(trx, destination, { ...change, told }, cause);
  await notifyStanding(trx, {
    workspaceId: ref.workspaceId,
    kind: 'standing_approval.voided',
    dedupeKey: `standing_voided:${ref.id}:${ref.version}`,
    provider: destination.provider,
    socialAccountId: ref.socialAccountId,
    postId: ref.postId,
    destinationId: ref.id,
    userIds: told,
  });
  return change.state;
}

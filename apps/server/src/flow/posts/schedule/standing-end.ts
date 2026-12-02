import { randomUUID } from 'node:crypto';
import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import { auditActor, writeDestinationAudit } from '../../../access/audit/write.ts';
import {
  destinationRef,
  type LockedDestination,
  lockCurrent,
  lockDestinations,
} from '../../../access/post-access/locks.ts';
import type { RequestContext } from '../../../base/http/request.ts';
import { recordPostSettlement } from '../../../identity/webhooks/events.ts';
import { dequeuePublish } from '../../../infrastructure/jobs/jobs.ts';
import { standingParties } from '../../../policy/approval-policy/scheduling-permission/standing.ts';
import { notifyStanding } from '../../../records/notifications/write.ts';
import { type TransitionTo, transition } from '../../../steps/publish/transition.ts';
import { discardPublishProgress, liveDestinations } from '../draft/destinations.ts';
import { UNFROZEN } from './freeze.ts';

export type CoverScope =
  | { readonly kind: 'standing'; readonly standingId: string }
  | { readonly kind: 'grant'; readonly grantId: string };

export interface CoverEnd {
  readonly ctx: RequestContext;
  readonly workspaceId: string;
  readonly postId: string;
  readonly rows: readonly LockedDestination[];
}

interface Outcome {
  readonly change: TransitionTo & { readonly reason: string };
  readonly action: string;
}

const BLOCKED: Outcome = {
  change: { state: 'blocked', reason: 'policy_denied' },
  action: 'destination.blocked',
};
const VOIDED: Outcome = {
  change: { state: 'draft', reason: 'approval_voided', set: UNFROZEN },
  action: 'destination.approval_voided',
};

// Retrying destinations keep their binding until the claim, which checks the cover again and voids it there.
async function coveredPosts(trx: TenantDb, workspaceId: string, ids: ReadonlySet<string>) {
  if (ids.size === 0) return [];
  const rows = await trx
    .selectFrom('post_destinations')
    .select('post_id')
    .distinct()
    .where('workspace_id', '=', workspaceId)
    .where('state', '=', 'scheduled')
    .where('standing_approval_id', 'in', [...ids])
    .orderBy('post_id')
    .execute();
  return rows.map((row) => row.post_id);
}

export async function endCoverLocked(trx: TenantDb, end: CoverEnd): Promise<void> {
  const { ctx, workspaceId, postId, rows } = end;
  if (rows.length === 0) return;
  const actor = await auditActor(trx, workspaceId, ctx);
  const correlationId = randomUUID();
  const live = await liveDestinations(
    trx,
    workspaceId,
    rows.map((row) => row.id),
  );
  for (const row of rows) {
    const standingId = row.standing_approval_id;
    if (standingId === null) continue;
    const parties = await standingParties(trx, workspaceId, standingId);
    const ref = destinationRef(workspaceId, postId, row, row.frozen_post_version);
    // A destination with a live item stops where it is (ADR-0085); a draft would hide it.
    const outcome = live.has(row.id) ? BLOCKED : VOIDED;
    await transition(trx, ref, outcome.change);
    await dequeuePublish(trx, row.id);
    await writeDestinationAudit(trx, {
      ctx,
      actor,
      post: { workspaceId, postId },
      row,
      action: outcome.action,
      postVersion: row.frozen_post_version,
      errorCode: outcome.change.reason,
      correlationId,
      args: { approval_source: 'standing', standing_approval_id: standingId },
    });
    await notifyStanding(trx, {
      workspaceId,
      kind: 'standing_approval.voided',
      dedupeKey: `standing_voided:${row.id}:${row.version}`,
      provider: row.provider,
      socialAccountId: row.social_account_id,
      postId,
      destinationId: row.id,
      userIds: [parties.granterId, parties.sponsorId],
    });
  }
  await discardPublishProgress(
    trx,
    workspaceId,
    rows.filter((row) => !live.has(row.id)).map((row) => row.id),
  );
  await recordPostSettlement(trx, workspaceId, postId);
}

async function scopedIds(trx: TenantDb, workspaceId: string, scope: CoverScope) {
  const query = trx
    .selectFrom('standing_approvals')
    .select('id')
    .where('workspace_id', '=', workspaceId);
  const found = await (scope.kind === 'standing'
    ? query.where('id', '=', scope.standingId)
    : query.where('grant_id', '=', scope.grantId)
  ).execute();
  return new Set(found.map((row) => row.id));
}

export async function endCover(
  trx: TenantDb,
  ctx: RequestContext,
  workspaceId: string,
  scope: CoverScope,
): Promise<void> {
  // Ends of cover take posts in different orders across passes, so they run one at a time per workspace.
  await sql`select pg_advisory_xact_lock(hashtextextended(${`standing_end:${workspaceId}`}, 0))`.execute(
    trx,
  );
  const ids = await scopedIds(trx, workspaceId, scope);
  for (const postId of await coveredPosts(trx, workspaceId, ids)) {
    await lockCurrent(trx, workspaceId, postId);
    const rows = await lockDestinations(trx, workspaceId, postId);
    const ended = rows.filter(
      (row) =>
        row.state === 'scheduled' &&
        row.standing_approval_id !== null &&
        ids.has(row.standing_approval_id),
    );
    await endCoverLocked(trx, { ctx, workspaceId, postId, rows: ended });
  }
}

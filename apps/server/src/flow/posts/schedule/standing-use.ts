import { randomUUID } from 'node:crypto';
import type { TenantDb } from '@kronaut/db';
import { type AuditCaller, auditActor } from '../../../access/audit/write.ts';
import type { LockedDestination } from '../../../access/post-access/locks.ts';
import { standingParties } from '../../../policy/approval-policy/scheduling-permission/standing.ts';
import { notifyStanding } from '../../../records/notifications/write.ts';

export interface StandingUse {
  readonly workspaceId: string;
  readonly postId: string;
  readonly postVersion: number;
  readonly row: LockedDestination;
  readonly standingId: string;
  readonly caller: AuditCaller;
}

export async function recordStandingUse(trx: TenantDb, use: StandingUse): Promise<void> {
  const { workspaceId, postId, postVersion, row, standingId } = use;
  const parties = await standingParties(trx, workspaceId, standingId);
  await trx
    .insertInto('audit_events')
    .values({
      workspace_id: workspaceId,
      ...(await auditActor(trx, workspaceId, use.caller)),
      action: 'destination.scheduled',
      resource_kind: 'destination',
      resource_id: row.id,
      post_id: postId,
      post_version: postVersion,
      social_account_ids: [row.social_account_id],
      outcome: 'ok',
      args_summary: JSON.stringify({
        approval_source: 'standing',
        standing_approval_id: standingId,
      }),
      correlation_id: randomUUID(),
    })
    .execute();
  await notifyStanding(trx, {
    workspaceId,
    kind: 'standing_approval.used',
    dedupeKey: `standing_used:${row.id}:${postVersion}`,
    provider: row.provider,
    socialAccountId: row.social_account_id,
    postId,
    destinationId: row.id,
    userIds: [parties.granterId, parties.sponsorId],
  });
}

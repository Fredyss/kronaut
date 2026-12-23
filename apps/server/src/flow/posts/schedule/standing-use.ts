import type { TenantDb } from '@kronaut/db';
import type { LockedDestination } from '../../../access/post-access/locks.ts';
import { standingParties } from '../../../policy/approval-policy/scheduling-permission/standing.ts';
import { notifyStanding } from '../../../records/notifications/write.ts';

export interface StandingUse {
  readonly workspaceId: string;
  readonly postId: string;
  readonly postVersion: number;
  readonly row: LockedDestination;
  readonly standingId: string;
}

export async function notifyStandingUse(trx: TenantDb, use: StandingUse): Promise<void> {
  const { workspaceId, postId, postVersion, row, standingId } = use;
  const parties = await standingParties(trx, workspaceId, standingId);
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

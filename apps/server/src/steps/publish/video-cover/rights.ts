import type { TenantDb } from '@kronaut/db';
import { Temporal } from 'temporal-polyfill';
import { claimCover } from '../../../policy/approval-policy/scheduling-permission/claim.ts';
import { type CoverKey, endCoversOf, selectCovers } from '../../../records/video-covers/covers.ts';
import { schedulerPrincipal } from '../principal.ts';

// Whether the post could still be sent with the right and the approval it was scheduled with. That the content is the
// approved one was proven when the video was sent, and the broker keeps that picture.
export async function rightHolds(
  trx: TenantDb,
  { workspaceId, destinationId }: CoverKey,
  now: Temporal.Instant,
): Promise<boolean> {
  const dest = await trx
    .selectFrom('post_destinations as d')
    .innerJoin('social_accounts as a', (join) =>
      join.onRef('a.workspace_id', '=', 'd.workspace_id').onRef('a.id', '=', 'd.social_account_id'),
    )
    .select([
      'd.post_id',
      'd.scheduled_by_user_id',
      'd.scheduled_by_grant_id',
      'd.approval_request_id',
      'd.standing_approval_id',
      'd.scheduled_at',
      'a.id as account_id',
      'a.brand_id',
      'a.location_id',
    ])
    .where('d.workspace_id', '=', workspaceId)
    .where('d.id', '=', destinationId)
    .executeTakeFirst();
  if (dest === undefined) return false;
  const { scheduled_by_grant_id: grantId, standing_approval_id: standingId } = dest;
  const scheduler = { userId: dest.scheduled_by_user_id, grantId };
  const cover = await claimCover(trx, {
    workspaceId,
    postId: dest.post_id,
    destinationId,
    bound: await schedulerPrincipal(trx, workspaceId, scheduler, now),
    approvalRequestId: dest.approval_request_id,
    standing:
      standingId === null || dest.scheduled_at === null
        ? null
        : {
            standingId,
            grantId,
            scheduledAt: Temporal.Instant.fromEpochMilliseconds(dest.scheduled_at.getTime()),
          },
    account: { id: dest.account_id, brandId: dest.brand_id, locationId: dest.location_id },
    now,
    prove: null,
    consentSchema: undefined,
  });
  return cover.kind === 'covered' || cover.kind === 'unproven';
}

// For whatever takes a right away or makes the approval rules stricter, in the same transaction: a cover that loses its
// right ends then, also if the right comes back a moment later.
export async function endLostCovers(
  trx: TenantDb,
  workspaceId: string,
  now: Temporal.Instant,
): Promise<void> {
  const waiting = await selectCovers(trx, workspaceId).where('state', '=', 'waiting').execute();
  const lost: string[] = [];
  for (const { destination_id: destinationId } of waiting) {
    if (!(await rightHolds(trx, { workspaceId, destinationId }, now))) lost.push(destinationId);
  }
  await endCoversOf(trx, workspaceId, 'right_ended', lost);
}

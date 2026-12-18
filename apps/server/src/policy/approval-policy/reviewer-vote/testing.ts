import type { TenantDb } from '@kronaut/db';
import type { Temporal } from 'temporal-polyfill';
import { postUnits } from '../../../access/post-access/units.ts';
import { postPolicy } from '../policy.ts';
import { snapshotAllows, voteRefusal } from './reviewer-vote.ts';

export interface VoteRef {
  readonly workspaceId: string;
  readonly linkId: string;
  readonly requestId: string;
}

// Expiry is no part of it: an expired link keeps its approvals, only a revoke withdraws them.
export async function reviewerVoteCounts(
  trx: TenantDb,
  ref: VoteRef,
  now: Temporal.Instant,
): Promise<boolean> {
  const link = await trx
    .selectFrom('review_links')
    .select(['created_by', 'invitee_email_normalized', 'can_decide', 'revoked_at'])
    .where('workspace_id', '=', ref.workspaceId)
    .where('id', '=', ref.linkId)
    .executeTakeFirstOrThrow();
  if (link.revoked_at !== null || !link.can_decide) return false;
  const found = await trx
    .selectFrom('approval_requests as q')
    .leftJoin('access_grants as g', (join) =>
      join
        .onRef('g.workspace_id', '=', 'q.workspace_id')
        .onRef('g.id', '=', 'q.requested_by_grant_id'),
    )
    .select(['q.post_id', 'q.policy_snapshot', 'q.requested_by_user_id', 'g.sponsor_user_id'])
    .where('q.workspace_id', '=', ref.workspaceId)
    .where('q.id', '=', ref.requestId)
    .executeTakeFirstOrThrow();
  const post = await trx
    .selectFrom('posts')
    .select(['id', 'brand_id', 'location_id'])
    .where('workspace_id', '=', ref.workspaceId)
    .where('id', '=', found.post_id)
    .executeTakeFirstOrThrow();
  const request = {
    workspaceId: ref.workspaceId,
    postId: post.id,
    units: await postUnits(trx, ref.workspaceId, post),
    snapshot: found.policy_snapshot,
  };
  if ((await voteRefusal(trx, { ...link, ended: false }, request, now)) !== null) return false;
  const requester = found.requested_by_user_id ?? found.sponsor_user_id;
  if (requester !== link.created_by) return true;
  const policy = await postPolicy(trx, ref.workspaceId, post.id);
  return policy.allowSelfApproval && snapshotAllows(found.policy_snapshot, 'allow_self_approval');
}

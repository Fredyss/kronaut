import type { TenantDb } from '@kronaut/db';
import type { Temporal } from 'temporal-polyfill';
import { postUnits } from '../../../access/post-access/units.ts';
import { linkVoteCounts, voteRefusal } from './reviewer-vote.ts';

export interface VoteRef {
  readonly workspaceId: string;
  readonly linkId: string;
  readonly requestId: string;
}

// Built only from the production pieces: linkVoteCounts for the link's own conditions, voteRefusal for the creator
// and the policy. Self-approval is left to approval_qualifying_votes, which no server copy restates.
export async function reviewerVoteCounts(
  trx: TenantDb,
  ref: VoteRef,
  now: Temporal.Instant,
): Promise<boolean> {
  const link = await trx
    .selectFrom('review_links as l')
    .select(['l.created_by', 'l.invitee_email_normalized'])
    .select(linkVoteCounts('l').as('counts'))
    .where('l.workspace_id', '=', ref.workspaceId)
    .where('l.id', '=', ref.linkId)
    .executeTakeFirstOrThrow();
  if (!link.counts) return false;
  const found = await trx
    .selectFrom('approval_requests as q')
    .innerJoin('posts as p', (join) =>
      join.onRef('p.workspace_id', '=', 'q.workspace_id').onRef('p.id', '=', 'q.post_id'),
    )
    .select(['p.id', 'p.brand_id', 'p.location_id', 'q.policy_snapshot'])
    .where('q.workspace_id', '=', ref.workspaceId)
    .where('q.id', '=', ref.requestId)
    .executeTakeFirstOrThrow();
  const request = {
    workspaceId: ref.workspaceId,
    postId: found.id,
    units: await postUnits(trx, ref.workspaceId, found),
    snapshot: found.policy_snapshot,
  };
  return (await voteRefusal(trx, { ...link, ended: false }, request, now)) === null;
}

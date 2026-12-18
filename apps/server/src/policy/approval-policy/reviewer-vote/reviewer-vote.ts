import { authorize, type ScopeUnit } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import type { Temporal } from 'temporal-polyfill';
import { postUnits } from '../../../access/post-access/units.ts';
import { bindUserIn } from '../../../base/http/caller/principal.ts';
import { postPolicy } from '../policy.ts';

export interface VoteLink {
  readonly created_by: string;
  readonly invitee_email_normalized: string | null;
}

export interface VoteRequest {
  readonly workspaceId: string;
  readonly postId: string;
  readonly units: readonly ScopeUnit[];
  readonly snapshot: unknown;
}

export type VoteRefusal =
  | 'link_ended'
  | 'creator_cannot_approve'
  | 'reviewer_links_off'
  | 'invitee_is_member';

function snapshotAllows(snapshot: unknown, flag: string): boolean {
  return (
    typeof snapshot === 'object' &&
    snapshot !== null &&
    (snapshot as Record<string, unknown>)[flag] === true
  );
}

// A reviewer decides with what its creator may do now, so the creator's own sign-in age is not what counts here.
async function creatorCanApprove(
  trx: TenantDb,
  link: VoteLink,
  request: VoteRequest,
  now: Temporal.Instant,
): Promise<boolean> {
  const bound = await bindUserIn(trx, request.workspaceId, link.created_by, now);
  if (bound === null) return false;
  const resource = {
    workspaceId: request.workspaceId,
    postId: request.postId,
    units: request.units,
  };
  const inputs = {
    now,
    isRequester: false,
    ...(bound.accessScope === undefined ? {} : { accessScope: bound.accessScope }),
  };
  return authorize(bound.principal, 'approvals:decide', resource, inputs).kind === 'allow';
}

async function inviteeIsMember(trx: TenantDb, link: VoteLink): Promise<boolean> {
  const { rows } = await sql<{ member: boolean }>`
    select workspace_member_email(${link.invitee_email_normalized}) as member`.execute(trx);
  return rows[0]?.member === true;
}

// Mirrors the link-only conditions of approval_qualifying_votes, for a link joined as `alias`.
export function linkVoteCounts(alias: string) {
  const column = (name: string) => sql.ref(`${alias}.${name}`);
  return sql<boolean>`coalesce(${column('revoked_at')} IS NULL AND ${column('can_decide')}
    AND NOT workspace_member_email(${column('invitee_email_normalized')}), false)`;
}

export interface CastVote {
  readonly decision: string;
  readonly approver_kind: string;
  readonly user_id: string | null;
  readonly review_link_id: string | null;
  readonly created_by: string | null;
  readonly link_counts: boolean;
}

// Another of the creator's links votes for the creator. Its other conditions (the policy, the creator's can_approve
// and reach) are the ones this link's own decision needs, so they hold whenever the flag matters.
export function isCreatorVote(
  row: CastVote,
  voter: { readonly creatorId: string; readonly linkId: string },
): boolean {
  if (row.decision !== 'approve') return false;
  if (row.approver_kind === 'user') return row.user_id === voter.creatorId;
  return (
    row.created_by === voter.creatorId && row.review_link_id !== voter.linkId && row.link_counts
  );
}

export async function voteRefusal(
  trx: TenantDb,
  link: VoteLink & { readonly ended: boolean },
  request: VoteRequest,
  now: Temporal.Instant,
): Promise<VoteRefusal | null> {
  if (link.ended) return 'link_ended';
  if (!(await creatorCanApprove(trx, link, request, now))) return 'creator_cannot_approve';
  const policy = await postPolicy(trx, request.workspaceId, request.postId);
  if (!policy.allowReviewerLinks || !snapshotAllows(request.snapshot, 'allow_reviewer_links')) {
    return 'reviewer_links_off';
  }
  if (await inviteeIsMember(trx, link)) return 'invitee_is_member';
  return null;
}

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

import { encodePublicId } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import * as z from 'zod';
import type { RequestContext } from '../../../base/http/request.ts';
import { consentSchemaOf } from '../../../policy/approval-policy/consent/consent-settings.ts';
import type { ReviewerDecideDeps } from './decide.ts';
import { actingReviewer, linkFacts } from './session.ts';

export const ReviewRequestSchema = z.object({
  requestId: z.string(),
  note: z.string().nullable(),
  destinationIds: z.array(z.string()),
  needsConsent: z
    .boolean()
    .describe(
      'A destination of the request needs a person to consent in the app, so a reviewer cannot approve it.',
    ),
  creatorVoted: z
    .boolean()
    .describe(
      "The link's creator already approved, in the app or through another of their links, so an approval here adds no vote (ADR-0090).",
    ),
  yourDecision: z.enum(['approve', 'reject', 'request_changes']).nullable(),
});

type ReviewRequest = z.input<typeof ReviewRequestSchema>;

function openRequests(trx: TenantDb, workspaceId: string, postIds: readonly string[]) {
  return trx
    .selectFrom('approval_requests')
    .select(['id', 'post_id', 'note'])
    .where('workspace_id', '=', workspaceId)
    .where('post_id', 'in', postIds)
    .where('state', '=', 'open')
    .execute();
}

function requestDestinations(trx: TenantDb, workspaceId: string, requestIds: readonly string[]) {
  return trx
    .selectFrom('approval_request_destinations as ard')
    .innerJoin('post_destinations as d', (join) =>
      join
        .onRef('d.workspace_id', '=', 'ard.workspace_id')
        .onRef('d.id', '=', 'ard.destination_id'),
    )
    .select(['ard.request_id', 'd.id', 'd.provider'])
    .where('ard.workspace_id', '=', workspaceId)
    .where('ard.request_id', 'in', requestIds)
    .execute();
}

interface Voter {
  readonly workspaceId: string;
  readonly linkId: string;
  readonly creatorId: string;
  readonly inviteeEmail: string | null;
}

function decisions(trx: TenantDb, voter: Voter, requestIds: readonly string[]) {
  return trx
    .selectFrom('approval_decisions as ad')
    .leftJoin('review_links as l', (join) =>
      join.onRef('l.workspace_id', '=', 'ad.workspace_id').onRef('l.id', '=', 'ad.review_link_id'),
    )
    .select(['ad.request_id', 'ad.decision', 'ad.approver_kind', 'ad.user_id', 'ad.review_link_id'])
    .select(['ad.reviewer_email_normalized', 'l.created_by'])
    .select(
      sql<boolean>`coalesce(l.revoked_at IS NULL AND l.can_decide
        AND NOT workspace_member_email(l.invitee_email_normalized), false)`.as('link_counts'),
    )
    .where('ad.workspace_id', '=', voter.workspaceId)
    .where('ad.request_id', 'in', requestIds)
    .execute();
}

type DecisionRow = Awaited<ReturnType<typeof decisions>>[number];

// Mirrors approval_qualifying_votes for another of the creator's links. Its other conditions (the policy, the
// creator's can_approve and reach) are the same ones this link's own decision needs, so they hold whenever the flag matters.
function isCreatorVote(row: DecisionRow, voter: Voter): boolean {
  if (row.decision !== 'approve') return false;
  if (row.approver_kind === 'user') return row.user_id === voter.creatorId;
  return (
    row.created_by === voter.creatorId && row.review_link_id !== voter.linkId && row.link_counts
  );
}

function yourDecision(rows: readonly DecisionRow[], voter: Voter): ReviewRequest['yourDecision'] {
  const own = rows.find(
    (row) =>
      row.approver_kind === 'reviewer' &&
      voter.inviteeEmail !== null &&
      row.reviewer_email_normalized === voter.inviteeEmail,
  );
  return own === undefined ? null : ReviewRequestSchema.shape.yourDecision.parse(own.decision);
}

export async function loadOpenRequests(
  trx: TenantDb,
  ctx: RequestContext,
  deps: ReviewerDecideDeps,
  postIds: readonly string[],
): Promise<Map<string, ReviewRequest>> {
  const requests = await openRequests(trx, actingReviewer(ctx).workspaceId, postIds);
  if (requests.length === 0) return new Map();
  const reviewer = actingReviewer(ctx);
  const link = await linkFacts(trx, reviewer, false);
  const voter: Voter = {
    workspaceId: reviewer.workspaceId,
    linkId: reviewer.reviewerId,
    creatorId: link.created_by,
    inviteeEmail: link.invitee_email_normalized,
  };
  const ids = requests.map((request) => request.id);
  const destinations = await requestDestinations(trx, voter.workspaceId, ids);
  const votes = await decisions(trx, voter, ids);
  return new Map(
    requests.map((request) => {
      const own = destinations.filter((d) => d.request_id === request.id);
      const cast = votes.filter((row) => row.request_id === request.id);
      return [
        request.post_id,
        {
          requestId: encodePublicId('approvalRequest', request.id),
          note: request.note,
          destinationIds: own.map((d) => encodePublicId('destination', d.id)),
          needsConsent: own.some((d) => consentSchemaOf(deps.providers, d.provider) !== undefined),
          creatorVoted: cast.some((row) => isCreatorVote(row, voter)),
          yourDecision: yourDecision(cast, voter),
        },
      ];
    }),
  );
}

import type { ScopeUnit } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { HttpError } from '../../../base/http/errors.ts';
import type { RequestContext } from '../../../base/http/request.ts';
import type { ProviderRegistry } from '../../../base/providers/providers.ts';
import { type LinkFacts, linkFacts } from '../../../infrastructure/review-link/facts.ts';
import { consentSchemaOf } from '../../../policy/approval-policy/consent/consent-settings.ts';
import { postPolicy } from '../../../policy/approval-policy/policy.ts';
import { voteRefusal } from '../../../policy/approval-policy/reviewer-vote/reviewer-vote.ts';
import { notifyReview, type ReviewKind } from '../../../records/notifications/review.ts';
import { lockRequest } from '../../../steps/approvals/locked.ts';
import { type DecisionKind, settle } from '../../../steps/approvals/settle.ts';
import { actingReviewer, auditReviewer, reviewerGate } from './session.ts';

const DUPLICATES: ReadonlySet<string> = new Set([
  'ux_decision_reviewer',
  'ux_decision_reviewer_normalized',
]);

type Refusal =
  | 'link_ended'
  | 'creator_cannot_approve'
  | 'reviewer_links_off'
  | 'invitee_is_member'
  | 'consent_required';

export interface ReviewerDecideDeps {
  readonly reviewKey: Uint8Array;
  readonly providers: ProviderRegistry;
}

interface Checked {
  readonly workspaceId: string;
  readonly postId: string;
  readonly units: readonly ScopeUnit[];
  readonly snapshot: unknown;
  readonly requestId: string;
  readonly decision: DecisionKind;
}

function refuse(code: Refusal): HttpError {
  return new HttpError('forbidden', 'This review link can no longer decide this request.', {
    details: [{ path: 'authorization', code }],
  });
}

async function needsConsent(trx: TenantDb, providers: ProviderRegistry, checked: Checked) {
  const rows = await trx
    .selectFrom('approval_request_destinations as ard')
    .innerJoin('post_destinations as d', (join) =>
      join
        .onRef('d.workspace_id', '=', 'ard.workspace_id')
        .onRef('d.id', '=', 'ard.destination_id'),
    )
    .select('d.provider')
    .where('ard.workspace_id', '=', checked.workspaceId)
    .where('ard.request_id', '=', checked.requestId)
    .execute();
  return rows.some((row) => consentSchemaOf(providers, row.provider) !== undefined);
}

async function liveRefusal(
  trx: TenantDb,
  ctx: RequestContext,
  deps: ReviewerDecideDeps,
  checked: Checked,
): Promise<Refusal | null> {
  const link = await linkFacts(trx, actingReviewer(ctx));
  const blocked = await voteRefusal(trx, { ...link, ended: !link.live }, checked, ctx.now);
  if (blocked !== null) return blocked;
  if (checked.decision === 'approve' && (await needsConsent(trx, deps.providers, checked))) {
    return 'consent_required';
  }
  return null;
}

function isDuplicate(err: unknown): boolean {
  const { code, constraint } = err as { code?: unknown; constraint?: unknown };
  return code === '23505' && typeof constraint === 'string' && DUPLICATES.has(constraint);
}

const NOTICE: Readonly<Record<DecisionKind, ReviewKind>> = {
  approve: 'review_link.approved',
  reject: 'review_link.rejected',
  request_changes: 'review_link.changes_requested',
};

interface DecisionRow {
  readonly checked: Checked;
  readonly link: LinkFacts;
  readonly linkId: string;
  readonly session: { readonly verified_at: Date | null };
}

async function insertRow(trx: TenantDb, row: DecisionRow): Promise<string> {
  const { checked, link, session } = row;
  try {
    const inserted = await trx
      .insertInto('approval_decisions')
      .values({
        workspace_id: checked.workspaceId,
        request_id: checked.requestId,
        decision: checked.decision,
        approver_kind: 'reviewer',
        review_link_id: row.linkId,
        reviewer_email: link.invitee_email,
        reviewer_email_normalized: link.invitee_email_normalized,
        otp_verified_at: session.verified_at,
      })
      .returning('id')
      .executeTakeFirstOrThrow();
    return inserted.id;
  } catch (err) {
    if (isDuplicate(err)) throw new HttpError('conflict', 'You already decided this request.');
    throw err;
  }
}

async function insertDecision(
  trx: TenantDb,
  ctx: RequestContext,
  key: Uint8Array,
  checked: Checked,
): Promise<void> {
  const reviewer = actingReviewer(ctx);
  const { link, session } = await reviewerGate(trx, ctx, key, { link: true, session: true });
  if (session.verified_at === null) throw new HttpError('forbidden', 'Verify the code first.');
  const id = await insertRow(trx, { checked, link, linkId: reviewer.reviewerId, session });
  const kind = NOTICE[checked.decision];
  await notifyReview(trx, {
    workspaceId: checked.workspaceId,
    kind,
    dedupeKey: `${kind}:${id}`,
    postId: checked.postId,
    linkCreatorId: link.created_by,
    requestId: checked.requestId,
  });
}

// A request outside the set reads as missing, before any lock, so a reviewer can't probe request ids or block other posts.
async function requireInSet(trx: TenantDb, ctx: RequestContext, requestId: string): Promise<void> {
  const reviewer = actingReviewer(ctx);
  const found = await trx
    .selectFrom('approval_requests')
    .select('post_id')
    .where('workspace_id', '=', reviewer.workspaceId)
    .where('id', '=', requestId)
    .executeTakeFirst();
  if (found === undefined || !reviewer.postIds.includes(found.post_id)) {
    throw new HttpError('not_found', 'Approval request not found.');
  }
}

export async function decideAsReviewer(
  trx: TenantDb,
  ctx: RequestContext,
  deps: ReviewerDecideDeps,
  input: { readonly requestId: string; readonly decision: DecisionKind },
): Promise<string> {
  const reviewer = actingReviewer(ctx);
  const { workspaceId } = reviewer;
  await requireInSet(trx, ctx, input.requestId);
  const { locked, units, request } = await lockRequest(trx, workspaceId, input.requestId);
  ctx.authorize('approvals:decide', { workspaceId, postId: locked.id, units });
  if (request.state !== 'open') {
    throw new HttpError('conflict', 'The approval request is already closed.');
  }
  const checked: Checked = {
    workspaceId,
    postId: locked.id,
    units,
    snapshot: request.policy_snapshot,
    ...input,
  };
  const refusal = await liveRefusal(trx, ctx, deps, checked);
  if (refusal !== null) throw refuse(refusal);
  await insertDecision(trx, ctx, deps.reviewKey, checked);
  const policy = await postPolicy(trx, workspaceId, locked.id);
  await auditReviewer(trx, {
    workspaceId,
    linkId: reviewer.reviewerId,
    action: 'review_link.decided',
    requestId: ctx.requestId,
    approvalRequestId: input.requestId,
    postId: locked.id,
    policy,
    args: { decision: input.decision },
  });
  await settle(trx, { workspaceId, request, policy }, input.decision);
  const closed = await trx
    .selectFrom('approval_requests')
    .select('state')
    .where('workspace_id', '=', workspaceId)
    .where('id', '=', input.requestId)
    .executeTakeFirstOrThrow();
  return closed.state;
}

import { randomUUID } from 'node:crypto';
import type { ReviewerPrincipal } from '@kronaut/core';
import type { Database, TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import { hmacToken } from '../../../base/crypto/crypto.ts';
import { HttpError } from '../../../base/http/errors.ts';
import type { RequestContext } from '../../../base/http/request.ts';
import {
  type CreatedReviewSession,
  createReviewSession,
  findReviewLink,
  REVIEW_COOKIE,
} from '../../../identity/auth/review-session.ts';

export type ReviewerAction =
  | 'review_link.opened'
  | 'review_link.code_issued'
  | 'review_link.code_sent'
  | 'review_link.code_unsent'
  | 'review_link.verified'
  | 'review_link.code_failed'
  | 'review_link.locked'
  | 'review_link.decided';

export interface ReviewerAudit {
  readonly workspaceId: string;
  readonly linkId: string;
  readonly action: ReviewerAction;
  readonly requestId: string;
  readonly args?: Readonly<Record<string, unknown>>;
  readonly approvalRequestId?: string;
  readonly postId?: string;
  readonly outcome?: 'ok' | 'error';
  readonly correlationId?: string;
}

export async function auditReviewer(trx: TenantDb, audit: ReviewerAudit): Promise<void> {
  await trx
    .insertInto('audit_events')
    .values({
      workspace_id: audit.workspaceId,
      actor_kind: 'reviewer',
      actor_id: audit.linkId,
      surface: 'public_link',
      action: audit.action,
      resource_kind: 'review_link',
      resource_id: audit.linkId,
      post_id: audit.postId ?? null,
      approval_request_id: audit.approvalRequestId ?? null,
      outcome: audit.outcome ?? 'ok',
      args_summary: JSON.stringify(audit.args ?? {}),
      correlation_id: audit.correlationId ?? randomUUID(),
      request_id: audit.requestId,
    })
    .execute();
}

export function actingReviewer(ctx: RequestContext): ReviewerPrincipal {
  const { principal } = ctx;
  if (principal?.kind !== 'reviewer') {
    throw new HttpError('internal', 'No reviewer is bound to this request.');
  }
  return principal;
}

// Each open adds a session, so a link keeps only its newest few and opening in a loop grows nothing.
const MAX_SESSIONS = 10;

export async function openLink(
  db: Database,
  key: Uint8Array,
  token: string,
  requestId: string,
): Promise<CreatedReviewSession> {
  const link = await findReviewLink(db, key, token);
  if (link === null) {
    throw new HttpError('unauthenticated', 'The review link is invalid, expired or revoked.');
  }
  const actor = { kind: 'reviewer', id: link.linkId } as const;
  return await db.withTenant(link.workspaceId, actor, async (trx) => {
    // The link row is locked before any session, in the same order as the code and decide routes.
    await trx
      .updateTable('review_links')
      .set({ last_used_at: sql<Date>`now()`, use_count: sql<number>`use_count + 1` })
      .where('workspace_id', '=', link.workspaceId)
      .where('id', '=', link.linkId)
      .execute();
    await trx
      .deleteFrom('review_sessions')
      .where('workspace_id', '=', link.workspaceId)
      .where('review_link_id', '=', link.linkId)
      .where((eb) =>
        eb.or([
          eb('expires_at', '<=', sql<Date>`now()`),
          eb('id', 'not in', (sub) =>
            sub
              .selectFrom('review_sessions')
              .select('id')
              .where('workspace_id', '=', link.workspaceId)
              .where('review_link_id', '=', link.linkId)
              .orderBy('created_at', 'desc')
              .orderBy('id', 'desc')
              .limit(MAX_SESSIONS - 1),
          ),
        ]),
      )
      .execute();
    const created = await createReviewSession(trx, key, link);
    await auditReviewer(trx, { ...link, action: 'review_link.opened', requestId });
    return created;
  });
}

// A read takes no row locks, so a page polling its session never waits behind a decision or a code check.
export async function currentSession(
  trx: TenantDb,
  ctx: RequestContext,
  key: Uint8Array,
  lock = true,
) {
  const reviewer = actingReviewer(ctx);
  const token = ctx.cookie(REVIEW_COOKIE) ?? '';
  const query = trx
    .selectFrom('review_sessions')
    .select(['id', 'verified_at', 'otp_hash'])
    .select(sql<boolean>`coalesce(otp_expires_at > now(), false)`.as('code_live'))
    .where('workspace_id', '=', reviewer.workspaceId)
    .where('review_link_id', '=', reviewer.reviewerId)
    .where('token_hash', '=', hmacToken(key, token));
  const row = await (lock ? query.forUpdate() : query).executeTakeFirst();
  if (row === undefined) throw new HttpError('unauthenticated', 'The review session has ended.');
  return row;
}

export async function linkFacts(trx: TenantDb, reviewer: ReviewerPrincipal, lock = true) {
  const query = trx
    .selectFrom('review_links as l')
    .innerJoin('workspaces as w', 'w.id', 'l.workspace_id')
    .select([
      'l.invitee_email',
      'l.invitee_email_normalized',
      'l.invitee_name',
      'l.language',
      'l.can_comment',
      'l.can_decide',
      'l.created_by',
      'l.expires_at',
      'l.otp_failures',
      'w.name as workspace',
    ])
    .select(sql<boolean>`coalesce(l.otp_locked_until > now(), false)`.as('locked'))
    .select(sql<boolean>`l.revoked_at IS NULL AND l.expires_at > now()`.as('live'))
    .where('l.workspace_id', '=', reviewer.workspaceId)
    .where('l.id', '=', reviewer.reviewerId);
  return await (lock ? query.modifyEnd(sql`for update of l`) : query).executeTakeFirstOrThrow();
}

export type LinkFacts = Awaited<ReturnType<typeof linkFacts>>;

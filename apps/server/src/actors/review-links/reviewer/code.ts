import { randomInt, randomUUID } from 'node:crypto';
import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import { constantTimeEqual, hmacToken } from '../../../base/crypto/crypto.ts';
import { denyError, HttpError } from '../../../base/http/errors.ts';
import type { RequestContext } from '../../../base/http/request.ts';
import { linkFacts } from '../../../infrastructure/review-link/facts.ts';
import type { Addressed } from './mail.ts';
import { actingReviewer, auditReviewer, reviewerGate } from './session.ts';

const CODE_TTL_SECONDS = 10 * 60;
const CODE_RESEND_SECONDS = 60;
const CODE_MAX_FAILURES = 5;

const LOCKED = { link: true, session: true } as const;

export type CodeCheck = 'verified' | 'wrong' | 'no_code' | 'locked';

function codeHash(key: Uint8Array, sessionId: string, code: string): Buffer {
  return hmacToken(key, `${sessionId}:${code}`);
}

export function lockedError(): HttpError {
  return new HttpError(
    'forbidden',
    'Too many wrong codes: this review link can no longer decide.',
    {
      details: [{ path: 'authorization', code: 'locked' }],
    },
  );
}

// The wait is read from the link's audit trail: evicting a session or using its code must not buy another mail.
// A code whose mail failed is left out, so a failed send can be retried at once.
async function refuseResend(trx: TenantDb, reviewer: { workspaceId: string; reviewerId: string }) {
  const row = await trx
    .selectFrom('audit_events as e')
    .select(
      sql<number>`coalesce(floor(extract(epoch from now() - max(e.occurred_at))), ${CODE_RESEND_SECONDS})::int`.as(
        'waited',
      ),
    )
    .where('e.workspace_id', '=', reviewer.workspaceId)
    .where('e.actor_id', '=', reviewer.reviewerId)
    .where('e.action', '=', 'review_link.code_issued')
    .where('e.occurred_at', '>', sql<Date>`now() - make_interval(secs => ${CODE_RESEND_SECONDS})`)
    .where(({ not, exists, selectFrom }) =>
      not(
        exists(
          selectFrom('audit_events as u')
            .select(sql`1`.as('one'))
            .whereRef('u.workspace_id', '=', 'e.workspace_id')
            .whereRef('u.correlation_id', '=', 'e.correlation_id')
            .where('u.action', '=', 'review_link.code_unsent'),
        ),
      ),
    )
    .executeTakeFirstOrThrow();
  if (row.waited < CODE_RESEND_SECONDS) {
    throw new HttpError('rate_limited', 'A code was just sent. Wait before asking again.', {
      retryAfterSeconds: CODE_RESEND_SECONDS - row.waited,
    });
  }
}

export interface IssuedCode {
  readonly addressed: Addressed;
  readonly code: string;
  readonly sessionId: string;
  readonly correlationId: string;
}

export async function issueCode(
  trx: TenantDb,
  ctx: RequestContext,
  key: Uint8Array,
): Promise<IssuedCode> {
  const reviewer = actingReviewer(ctx);
  if (!reviewer.canDecide) throw denyError('not_approver');
  const { link, session } = await reviewerGate(trx, ctx, key, LOCKED);
  if (link.locked) throw lockedError();
  await refuseResend(trx, reviewer);
  const code = randomInt(0, 1_000_000).toString().padStart(6, '0');
  await trx
    .updateTable('review_sessions')
    .set({
      otp_hash: codeHash(key, session.id, code),
      otp_expires_at: sql<Date>`now() + make_interval(secs => ${CODE_TTL_SECONDS})`,
    })
    .where('workspace_id', '=', reviewer.workspaceId)
    .where('id', '=', session.id)
    .execute();
  const correlationId = randomUUID();
  await auditReviewer(trx, {
    workspaceId: reviewer.workspaceId,
    linkId: reviewer.reviewerId,
    action: 'review_link.code_issued',
    requestId: ctx.requestId,
    correlationId,
  });
  const addressed = {
    to: link.invitee_email ?? '',
    language: link.language,
    workspace: link.workspace,
  };
  return { addressed, code, sessionId: session.id, correlationId };
}

// A code that never reached the invitee is cleared, unless a later request has replaced it already.
export async function recordCodeMail(
  trx: TenantDb,
  ctx: RequestContext,
  key: Uint8Array,
  mail: { readonly issued: IssuedCode; readonly sent: boolean },
): Promise<void> {
  const reviewer = actingReviewer(ctx);
  const { issued, sent } = mail;
  await linkFacts(trx, reviewer);
  if (!sent) {
    await trx
      .updateTable('review_sessions')
      .set({ otp_hash: null, otp_expires_at: null })
      .where('workspace_id', '=', reviewer.workspaceId)
      .where('id', '=', issued.sessionId)
      .where('otp_hash', '=', codeHash(key, issued.sessionId, issued.code))
      .execute();
  }
  await auditReviewer(trx, {
    workspaceId: reviewer.workspaceId,
    linkId: reviewer.reviewerId,
    action: sent ? 'review_link.code_sent' : 'review_link.code_unsent',
    requestId: ctx.requestId,
    correlationId: issued.correlationId,
    outcome: sent ? 'ok' : 'error',
  });
}

async function recordFailure(trx: TenantDb, ctx: RequestContext, failures: number) {
  const reviewer = actingReviewer(ctx);
  const locks = failures + 1 >= CODE_MAX_FAILURES;
  await trx
    .updateTable('review_links')
    .set({
      otp_failures: failures + 1,
      ...(locks ? { otp_locked_until: sql<Date>`expires_at` } : {}),
    })
    .where('workspace_id', '=', reviewer.workspaceId)
    .where('id', '=', reviewer.reviewerId)
    .execute();
  const ids = { workspaceId: reviewer.workspaceId, linkId: reviewer.reviewerId };
  await auditReviewer(trx, { ...ids, action: 'review_link.code_failed', requestId: ctx.requestId });
  if (!locks) return 'wrong';
  // A locked link can't decide through any session, so the pending codes and verified sessions all end.
  await trx
    .updateTable('review_sessions')
    .set({ otp_hash: null, otp_expires_at: null, verified_at: null })
    .where('workspace_id', '=', reviewer.workspaceId)
    .where('review_link_id', '=', reviewer.reviewerId)
    .execute();
  await auditReviewer(trx, { ...ids, action: 'review_link.locked', requestId: ctx.requestId });
  return 'locked';
}

export async function checkCode(
  trx: TenantDb,
  ctx: RequestContext,
  key: Uint8Array,
  code: string,
): Promise<CodeCheck> {
  const reviewer = actingReviewer(ctx);
  if (!reviewer.canDecide) throw denyError('not_approver');
  const { link, session } = await reviewerGate(trx, ctx, key, LOCKED);
  if (link.locked) return 'locked';
  // Only a guess at a live code counts towards the lock, so a reviewer who switched devices can't lock the link.
  if (!session.code_live || session.otp_hash === null) return 'no_code';
  if (!constantTimeEqual(codeHash(key, session.id, code), session.otp_hash)) {
    return await recordFailure(trx, ctx, link.otp_failures);
  }
  await trx
    .updateTable('review_sessions')
    .set({ verified_at: sql<Date>`now()`, otp_hash: null, otp_expires_at: null })
    .where('workspace_id', '=', reviewer.workspaceId)
    .where('id', '=', session.id)
    .execute();
  await trx
    .updateTable('review_links')
    .set({ otp_failures: 0 })
    .where('workspace_id', '=', reviewer.workspaceId)
    .where('id', '=', reviewer.reviewerId)
    .execute();
  await auditReviewer(trx, {
    workspaceId: reviewer.workspaceId,
    linkId: reviewer.reviewerId,
    action: 'review_link.verified',
    requestId: ctx.requestId,
  });
  return 'verified';
}

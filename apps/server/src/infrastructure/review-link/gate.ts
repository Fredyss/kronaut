import type { ReviewerPrincipal } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import { HttpError } from '../../base/http/errors.ts';
import { linkFacts } from './facts.ts';

export interface GateLocks {
  readonly link: boolean;
  readonly session: boolean;
}

// A read takes no row locks, so a page polling its session never waits behind a decision or a code check.
async function sessionOf(
  trx: TenantDb,
  reviewer: ReviewerPrincipal,
  tokenHash: Buffer,
  lock: boolean,
) {
  const query = trx
    .selectFrom('review_sessions')
    .select(['id', 'verified_at', 'otp_hash'])
    .select(sql<boolean>`coalesce(otp_expires_at > now(), false)`.as('code_live'))
    .where('workspace_id', '=', reviewer.workspaceId)
    .where('review_link_id', '=', reviewer.reviewerId)
    .where('token_hash', '=', tokenHash);
  const row = await (lock ? query.forUpdate() : query).executeTakeFirst();
  if (row === undefined) throw new HttpError('unauthenticated', 'The review session has ended.');
  return row;
}

// The link row is locked before any of its sessions, the one order every reviewer action takes.
export async function gateReviewer(
  trx: TenantDb,
  reviewer: ReviewerPrincipal,
  tokenHash: Buffer,
  locks: GateLocks,
) {
  const link = await linkFacts(trx, reviewer, locks.link);
  const session = await sessionOf(trx, reviewer, tokenHash, locks.session);
  return { link, session };
}

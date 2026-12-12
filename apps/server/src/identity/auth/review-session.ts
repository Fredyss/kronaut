import type { Database, TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import { Temporal } from 'temporal-polyfill';
import { hmacToken, randomToken, TOKEN_PREFIX } from '../../base/crypto/crypto.ts';

export const REVIEW_COOKIE = '__Host-kronaut_review';
export const REVIEW_SESSION_MS = 7 * 24 * 60 * 60 * 1000;

const SESSION_TOKEN = /^kro_rvs_[A-Za-z0-9_-]{43}$/;
const LINK_TOKEN = /^kro_rvw_[A-Za-z0-9_-]{43}$/;

export interface ReviewSessionRecord {
  readonly workspaceId: string;
  readonly sessionId: string;
  readonly linkId: string;
  readonly verifiedAt: Temporal.Instant | null;
}

export interface OpenedLink {
  readonly workspaceId: string;
  readonly linkId: string;
}

interface SessionRow {
  workspace_id: string;
  session_id: string;
  review_link_id: string;
  verified_at: Date | null;
}

function instant(date: Date): Temporal.Instant {
  return Temporal.Instant.fromEpochMilliseconds(date.getTime());
}

export async function findReviewSession(
  db: Database,
  key: Uint8Array,
  token: string,
): Promise<ReviewSessionRecord | null> {
  if (!SESSION_TOKEN.test(token)) return null;
  const hash = hmacToken(key, token);
  const { rows } = await db.withActor({ kind: 'system' }, (trx) =>
    sql<SessionRow>`select * from auth_lookup_review_session(${hash})`.execute(trx),
  );
  const row = rows[0];
  if (row === undefined) return null;
  return {
    workspaceId: row.workspace_id,
    sessionId: row.session_id,
    linkId: row.review_link_id,
    verifiedAt: row.verified_at === null ? null : instant(row.verified_at),
  };
}

export async function findReviewLink(
  db: Database,
  key: Uint8Array,
  token: string,
): Promise<OpenedLink | null> {
  if (!LINK_TOKEN.test(token)) return null;
  const hash = hmacToken(key, token);
  const { rows } = await db.withActor({ kind: 'system' }, (trx) =>
    sql<{
      workspace_id: string;
      review_link_id: string;
    }>`select * from auth_lookup_review_link(${hash})`.execute(trx),
  );
  const row = rows[0];
  return row === undefined ? null : { workspaceId: row.workspace_id, linkId: row.review_link_id };
}

export interface CreatedReviewSession {
  readonly token: string;
  readonly maxAgeSeconds: number;
}

// The session ends with its link, so a cookie never outlives what it opened.
export async function createReviewSession(
  trx: TenantDb,
  key: Uint8Array,
  link: OpenedLink,
): Promise<CreatedReviewSession> {
  const token = randomToken(TOKEN_PREFIX.reviewSession);
  const row = await trx
    .insertInto('review_sessions')
    .values({
      workspace_id: link.workspaceId,
      review_link_id: link.linkId,
      token_hash: hmacToken(key, token),
      expires_at: sql<Date>`least(now() + make_interval(secs => ${REVIEW_SESSION_MS / 1000}),
        (SELECT expires_at FROM review_links WHERE workspace_id = ${link.workspaceId} AND id = ${link.linkId}))`,
    })
    .returning(sql<number>`extract(epoch from expires_at - now())::int`.as('seconds'))
    .executeTakeFirstOrThrow();
  return { token, maxAgeSeconds: row.seconds };
}

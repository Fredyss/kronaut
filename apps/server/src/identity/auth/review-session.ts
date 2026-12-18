import type { Database, TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import { Temporal } from 'temporal-polyfill';
import { hmacToken, randomToken, TOKEN_PREFIX } from '../../base/crypto/crypto.ts';
import { linkUsable } from '../../infrastructure/review-link/usable.ts';

export const REVIEW_COOKIE = '__Host-kronaut_review';
const REVIEW_SESSION_MS = 7 * 24 * 60 * 60 * 1000;

const SESSION_TOKEN = /^kro_rvs_([A-Za-z0-9_-]{22})[A-Za-z0-9_-]{43}$/;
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

function instant(date: Date): Temporal.Instant {
  return Temporal.Instant.fromEpochMilliseconds(date.getTime());
}

function uuidOf(bytes: Buffer): string {
  const hex = bytes.toString('hex');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

// The cookie names its workspace, so it is found under that tenant's row security, with no cross-tenant lookup.
function workspaceOf(token: string): string | null {
  const part = SESSION_TOKEN.exec(token)?.[1];
  if (part === undefined) return null;
  const bytes = Buffer.from(part, 'base64url');
  return bytes.length === 16 ? uuidOf(bytes) : null;
}

function sessionToken(workspaceId: string): string {
  const workspace = Buffer.from(workspaceId.replaceAll('-', ''), 'hex').toString('base64url');
  return randomToken(`${TOKEN_PREFIX.reviewSession}${workspace}`);
}

export async function findReviewSession(
  db: Database,
  key: Uint8Array,
  token: string,
): Promise<ReviewSessionRecord | null> {
  const workspaceId = workspaceOf(token);
  if (workspaceId === null) return null;
  const hash = hmacToken(key, token);
  const row = await db.withTenant(workspaceId, { kind: 'system' }, (trx) =>
    trx
      .selectFrom('review_sessions as s')
      .innerJoin('review_links as l', (join) =>
        join.onRef('l.workspace_id', '=', 's.workspace_id').onRef('l.id', '=', 's.review_link_id'),
      )
      .select(['s.id', 's.review_link_id', 's.verified_at'])
      .where('s.workspace_id', '=', workspaceId)
      .where('s.token_hash', '=', hash)
      .where('s.expires_at', '>', sql<Date>`now()`)
      .where(linkUsable('l'))
      .executeTakeFirst(),
  );
  if (row === undefined) return null;
  return {
    workspaceId,
    sessionId: row.id,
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
  const token = sessionToken(link.workspaceId);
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

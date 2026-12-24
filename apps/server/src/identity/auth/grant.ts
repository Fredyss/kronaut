import { randomBytes } from 'node:crypto';
import type { Database } from '@kronaut/db';
import { sql } from 'kysely';
import { hmacToken, randomToken } from '../../base/crypto/crypto.ts';

const GRANT_TOKEN = /^kro_[0-9a-z]{16,32}_[A-Za-z0-9_-]{16,256}$/;
const BEARER = /^Bearer ([^\s]+)$/i;
const KEY_ID_BYTES = 8;

export const GRANT_HASH_KEY_VERSION = 1;

export interface GrantTokenRecord {
  readonly workspaceId: string;
  readonly grantId: string;
  readonly scopes: readonly string[];
  readonly sponsorUserId: string;
}

interface GrantTokenRow {
  workspace_id: string;
  grant_id: string;
  token_kind: string;
  scopes: string[];
  sponsor_user_id: string;
  paused: boolean;
}

export type FoundGrant = GrantTokenRecord | 'paused';

export function bearerToken(header: string): string | null {
  return BEARER.exec(header.trim())?.[1] ?? null;
}

export function isGrantToken(value: string): boolean {
  return GRANT_TOKEN.test(value);
}

export interface MintedGrantToken {
  readonly token: string;
  readonly keyId: string;
}

export function mintGrantToken(): MintedGrantToken {
  const keyId = randomBytes(KEY_ID_BYTES).toString('hex');
  return { token: randomToken(`kro_${keyId}_`), keyId };
}

export function hashGrantToken(key: Uint8Array, token: string): Buffer {
  return hmacToken(key, token);
}

// An OAuth access token is good only on the MCP route and the routes its tools run in-process (ADR-0088).
export async function findGrantToken(
  db: Database,
  key: Uint8Array,
  token: string,
  onMcp: boolean,
): Promise<FoundGrant | null> {
  if (!isGrantToken(token)) return null;
  const hash = hashGrantToken(key, token);
  const result = await db.withActor({ kind: 'system' }, (trx) =>
    sql<GrantTokenRow>`select * from auth_lookup_grant_token(${hash})`.execute(trx),
  );
  const row = result.rows[0];
  if (row === undefined || row.token_kind === 'refresh') return null;
  if (row.token_kind === 'access' && !onMcp) return null;
  if (row.paused !== false) return 'paused';
  return {
    workspaceId: row.workspace_id,
    grantId: row.grant_id,
    scopes: row.scopes,
    sponsorUserId: row.sponsor_user_id,
  };
}

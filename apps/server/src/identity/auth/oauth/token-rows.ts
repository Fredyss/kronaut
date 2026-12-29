import type { Database, TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import { hashGrantToken, isGrantToken } from '../grant.ts';
import { SYSTEM } from './tokens.ts';

export interface FoundToken {
  readonly workspaceId: string;
  readonly grantId: string;
  readonly hash: Buffer;
}

export interface LockedToken {
  readonly kind: string;
  readonly familyId: string | null;
  readonly usedAt: Date | null;
  readonly revokedAt: Date | null;
  readonly live: boolean;
}

export interface LockedGrant {
  readonly clientId: string | null;
  readonly sponsorUserId: string;
  readonly scopes: readonly string[];
  readonly revokedAt: Date | null;
  readonly paused: boolean;
}

export async function findOAuthToken(
  db: Database,
  key: Uint8Array,
  token: string,
): Promise<FoundToken | null> {
  if (!isGrantToken(token)) return null;
  const hash = hashGrantToken(key, token);
  const result = await db.withActor(SYSTEM, (trx) =>
    sql<{
      workspace_id: string;
      grant_id: string;
    }>`select workspace_id, grant_id from auth_lookup_oauth_token(${hash})`.execute(trx),
  );
  const row = result.rows[0];
  return row === undefined ? null : { workspaceId: row.workspace_id, grantId: row.grant_id, hash };
}

// The grant row is locked before the token row, the same order a grant revoke takes them in.
export async function lockTokenAndGrant(
  trx: TenantDb,
  found: FoundToken,
): Promise<{ readonly token: LockedToken; readonly grant: LockedGrant } | null> {
  const grant = await trx
    .selectFrom('access_grants')
    .select(['oauth_client_id', 'sponsor_user_id', 'scopes', 'revoked_at', 'paused_at'])
    .where('workspace_id', '=', found.workspaceId)
    .where('id', '=', found.grantId)
    .forUpdate()
    .executeTakeFirst();
  const token = await trx
    .selectFrom('grant_tokens')
    .select([
      'kind',
      'family_id',
      'used_at',
      'revoked_at',
      sql<boolean>`expires_at > now()`.as('live'),
    ])
    .where('workspace_id', '=', found.workspaceId)
    .where('token_hash', '=', found.hash)
    .forUpdate()
    .executeTakeFirst();
  if (grant === undefined || token === undefined) return null;
  return {
    token: {
      kind: token.kind,
      familyId: token.family_id,
      usedAt: token.used_at,
      revokedAt: token.revoked_at,
      live: token.live,
    },
    grant: {
      clientId: grant.oauth_client_id,
      sponsorUserId: grant.sponsor_user_id,
      scopes: grant.scopes,
      revokedAt: grant.revoked_at,
      paused: grant.paused_at !== null,
    },
  };
}

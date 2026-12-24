import { encodePublicId } from '@kronaut/core';
import type { Actor, Database, TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import type { Logger } from 'pino';
import { GRANT_HASH_KEY_VERSION, hashGrantToken, mintGrantToken } from '../grant.ts';

const ACCESS_TOKEN_SECONDS = 3600;

export const SYSTEM: Actor = { kind: 'system' };

export type OAuthError = 'invalid_grant' | 'invalid_client' | 'invalid_target';

export interface IssuedTokens {
  readonly accessToken: string;
  readonly refreshToken: string;
  readonly expiresIn: number;
  readonly scope: string;
}

export type TokenResult =
  | { readonly ok: true; readonly tokens: IssuedTokens }
  | { readonly ok: false; readonly error: OAuthError | 'paused' };

export interface OAuthDeps {
  readonly db: Database;
  readonly grantKey: Uint8Array;
  readonly origin: string;
  readonly requestId: string;
  readonly logger: Logger;
}

export interface TokenFamily {
  readonly workspaceId: string;
  readonly grantId: string;
  readonly familyId: string;
  readonly scopes: readonly string[];
}

export function refused(error: OAuthError | 'paused'): TokenResult {
  return { ok: false, error };
}

export function mcpResource(origin: string, workspaceId: string): string {
  return `${origin}/v1/workspaces/${encodePublicId('workspace', workspaceId)}/mcp`;
}

async function insertToken(
  trx: TenantDb,
  key: Uint8Array,
  family: TokenFamily,
  refresh: boolean,
): Promise<string> {
  const minted = mintGrantToken();
  // A family lives 30 days past its last refresh and 365 days past consent at most (ADR-0088).
  const expires = refresh
    ? sql<Date>`least(now() + interval '30 days', (select g.created_at + interval '365 days'
        from access_grants g where g.workspace_id = ${family.workspaceId} and g.id = ${family.grantId}))`
    : sql<Date>`now() + make_interval(secs => ${ACCESS_TOKEN_SECONDS})`;
  await trx
    .insertInto('grant_tokens')
    .values({
      workspace_id: family.workspaceId,
      grant_id: family.grantId,
      kind: refresh ? 'refresh' : 'access',
      key_id: minted.keyId,
      token_hash: hashGrantToken(key, minted.token),
      hash_key_version: GRANT_HASH_KEY_VERSION,
      family_id: refresh ? family.familyId : null,
      expires_at: expires,
    })
    .execute();
  return minted.token;
}

export async function issueTokens(
  trx: TenantDb,
  key: Uint8Array,
  family: TokenFamily,
): Promise<TokenResult> {
  const accessToken = await insertToken(trx, key, family, false);
  const refreshToken = await insertToken(trx, key, family, true);
  return {
    ok: true,
    tokens: {
      accessToken,
      refreshToken,
      expiresIn: ACCESS_TOKEN_SECONDS,
      scope: family.scopes.join(' '),
    },
  };
}

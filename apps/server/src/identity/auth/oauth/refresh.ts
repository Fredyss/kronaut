import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import { findClient, type OAuthClient } from './clients.ts';
import { type GrantEvent, revokeOAuthGrant } from './grant-audit.ts';
import { type FoundToken, findOAuthToken, lockTokenAndGrant } from './token-rows.ts';
import {
  issueTokens,
  mcpResource,
  type OAuthDeps,
  refused,
  SYSTEM,
  type TokenResult,
} from './tokens.ts';

export interface RefreshRequest {
  readonly refreshToken: string;
  readonly clientId: string;
  readonly resource: string | null;
}

interface Refreshing {
  readonly deps: OAuthDeps;
  readonly req: RefreshRequest;
  readonly client: OAuthClient;
  readonly found: FoundToken;
}

async function refreshIn(trx: TenantDb, r: Refreshing): Promise<TokenResult> {
  const locked = await lockTokenAndGrant(trx, r.found);
  if (locked === null) return refused('invalid_grant');
  const { token, grant } = locked;
  if (token.kind !== 'refresh' || token.familyId === null) return refused('invalid_grant');
  if (token.revokedAt !== null || grant.revokedAt !== null) return refused('invalid_grant');
  if (grant.clientId !== r.client.id) return refused('invalid_grant');
  const { workspaceId, grantId } = r.found;
  // OAuth 2.1 reuse rule with no grace window: a spent refresh token ends the connection (ADR-0088).
  if (token.usedAt !== null) {
    const event: GrantEvent = {
      workspaceId,
      grantId,
      actor: { kind: 'system' },
      requestId: r.deps.requestId,
    };
    await revokeOAuthGrant(trx, event, 'refresh_reused');
    return refused('invalid_grant');
  }
  if (!token.live) return refused('invalid_grant');
  // The token stays unspent, so the app can use it once a person confirms the connection (ADR-0111).
  if (grant.paused) return refused('paused');
  if (r.req.resource !== null && r.req.resource !== mcpResource(r.deps.origin, workspaceId)) {
    return refused('invalid_target');
  }
  await trx
    .updateTable('grant_tokens')
    .set({ used_at: sql`now()` })
    .where('workspace_id', '=', workspaceId)
    .where('token_hash', '=', r.found.hash)
    .execute();
  const family = { workspaceId, grantId, familyId: token.familyId, scopes: grant.scopes };
  return await issueTokens(trx, r.deps.grantKey, family);
}

export async function refreshTokens(deps: OAuthDeps, req: RefreshRequest): Promise<TokenResult> {
  const client = await findClient(deps.db, req.clientId);
  if (client === null) return refused('invalid_client');
  const found = await findOAuthToken(deps.db, deps.grantKey, req.refreshToken);
  if (found === null) return refused('invalid_grant');
  const refreshing: Refreshing = { deps, req, client, found };
  return await deps.db.withTenant(found.workspaceId, SYSTEM, (trx) => refreshIn(trx, refreshing));
}

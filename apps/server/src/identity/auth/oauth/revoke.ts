import type { Actor, TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import { findClient } from './clients.ts';
import { type GrantEvent, revokeOAuthGrant } from './grant-audit.ts';
import { type FoundToken, findOAuthToken, lockTokenAndGrant } from './token-rows.ts';
import type { OAuthDeps } from './tokens.ts';

const SYSTEM: Actor = { kind: 'system' };

export interface RevokeRequest {
  readonly token: string;
  readonly clientId: string;
}

async function revokeIn(
  trx: TenantDb,
  deps: OAuthDeps,
  found: FoundToken,
  clientId: string,
): Promise<void> {
  const locked = await lockTokenAndGrant(trx, found);
  if (locked === null || locked.grant.clientId !== clientId) return;
  if (locked.token.kind === 'refresh') {
    const event: GrantEvent = {
      workspaceId: found.workspaceId,
      grantId: found.grantId,
      actor: { kind: 'grant', id: found.grantId, sponsorUserId: locked.grant.sponsorUserId },
      requestId: deps.requestId,
    };
    await revokeOAuthGrant(trx, event, 'client_revoked');
    return;
  }
  await trx
    .updateTable('grant_tokens')
    .set({ revoked_at: sql`now()` })
    .where('workspace_id', '=', found.workspaceId)
    .where('token_hash', '=', found.hash)
    .where('revoked_at', 'is', null)
    .execute();
}

// RFC 7009: an unknown token, or one another client holds, is answered the same as a revoked one.
export async function revokeToken(deps: OAuthDeps, req: RevokeRequest): Promise<void> {
  const client = await findClient(deps.db, req.clientId);
  if (client === null) return;
  const found = await findOAuthToken(deps.db, deps.grantKey, req.token);
  if (found === null) return;
  await deps.db.withTenant(found.workspaceId, SYSTEM, (trx) =>
    revokeIn(trx, deps, found, client.id),
  );
}

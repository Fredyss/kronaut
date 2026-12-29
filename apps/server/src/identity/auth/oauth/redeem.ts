import { randomUUID } from 'node:crypto';
import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import { lockSponsor } from '../access-review/lock.ts';
import { insertAccess } from '../grants/save.ts';
import { findClient, type OAuthClient, verifiedHost } from './clients.ts';
import { hashCode, isCode } from './codes.ts';
import { auditGrant, type GrantEvent, revokeOAuthGrant } from './grant-audit.ts';
import { s256Matches } from './pkce.ts';
import { issueTokens, type OAuthDeps, refused, SYSTEM, type TokenResult } from './tokens.ts';

export interface RedeemRequest {
  readonly code: string;
  readonly clientId: string;
  readonly redirectUri: string;
  readonly codeVerifier: string;
  readonly resource: string | null;
}

interface CodeRow {
  readonly client_id: string;
  readonly sponsor_user_id: string;
  readonly redirect_uri: string;
  readonly code_challenge: string;
  readonly resource: string;
  readonly scopes: string[];
  readonly resource_scope: string;
  readonly brand_ids: string[];
  readonly location_ids: string[];
  readonly account_ids: string[];
  readonly redeemed_at: Date | null;
  readonly grant_id: string | null;
  readonly live: boolean;
}

interface Redeeming {
  readonly deps: OAuthDeps;
  readonly req: RedeemRequest;
  readonly client: OAuthClient;
  readonly hash: Buffer;
  readonly workspaceId: string;
}

async function codeWorkspace(deps: OAuthDeps, hash: Buffer): Promise<string | null> {
  const result = await deps.db.withActor(SYSTEM, (trx) =>
    sql<{ workspace_id: string }>`select workspace_id from auth_lookup_oauth_code(${hash})`.execute(
      trx,
    ),
  );
  return result.rows[0]?.workspace_id ?? null;
}

function lockCode(trx: TenantDb, r: Redeeming): Promise<CodeRow | undefined> {
  return trx
    .selectFrom('oauth_codes')
    .select([
      'client_id',
      'sponsor_user_id',
      'redirect_uri',
      'code_challenge',
      'resource',
      'scopes',
      'resource_scope',
      'brand_ids',
      'location_ids',
      'account_ids',
      'redeemed_at',
      'grant_id',
      sql<boolean>`expires_at > now()`.as('live'),
    ])
    .where('workspace_id', '=', r.workspaceId)
    .where('code_hash', '=', r.hash)
    .forUpdate()
    .executeTakeFirst();
}

function matches(row: CodeRow, r: Redeeming): boolean {
  return (
    row.live &&
    row.client_id === r.client.id &&
    row.redirect_uri === r.req.redirectUri &&
    s256Matches(r.req.codeVerifier, row.code_challenge)
  );
}

async function replaceOlder(trx: TenantDb, event: GrantEvent, row: CodeRow): Promise<void> {
  const older = await trx
    .selectFrom('access_grants')
    .select('id')
    .where('workspace_id', '=', event.workspaceId)
    .where('oauth_client_id', '=', row.client_id)
    .where('sponsor_user_id', '=', row.sponsor_user_id)
    .where('revoked_at', 'is', null)
    .where('id', '!=', event.grantId)
    .execute();
  for (const grant of older) {
    await revokeOAuthGrant(trx, { ...event, grantId: grant.id }, 'replaced');
  }
}

async function createGrant(trx: TenantDb, r: Redeeming, row: CodeRow): Promise<string> {
  // Two redeems for the same client and sponsor would each miss the other's uncommitted grant in replaceOlder.
  const pair = `oauth-grant:${r.workspaceId}:${row.client_id}:${row.sponsor_user_id}`;
  await sql`select pg_advisory_xact_lock(hashtextextended(${pair}, 0))`.execute(trx);
  await lockSponsor(trx, row.sponsor_user_id);
  const created = await trx
    .insertInto('access_grants')
    .values({
      workspace_id: r.workspaceId,
      kind: 'oauth',
      name: r.client.name,
      sponsor_user_id: row.sponsor_user_id,
      oauth_client_id: r.client.id,
      scopes: row.scopes,
      resource_scope: row.resource_scope,
      oauth_redirect_origin: new URL(row.redirect_uri).origin,
      oauth_client_host: verifiedHost(r.client),
    })
    .returning('id')
    .executeTakeFirstOrThrow();
  const access = {
    brandIds: row.brand_ids,
    locationIds: row.location_ids,
    accountIds: row.account_ids,
  };
  await insertAccess(trx, r.workspaceId, created.id, access);
  const event: GrantEvent = {
    workspaceId: r.workspaceId,
    grantId: created.id,
    actor: { kind: 'user', id: row.sponsor_user_id },
    requestId: r.deps.requestId,
  };
  await auditGrant(trx, event, 'grant.created', {
    client_id: r.client.clientId,
    scopes: row.scopes,
    resource_scope: row.resource_scope,
    access_rows: access.brandIds.length + access.locationIds.length + access.accountIds.length,
  });
  await replaceOlder(trx, event, row);
  return created.id;
}

async function redeemIn(trx: TenantDb, r: Redeeming): Promise<TokenResult> {
  const row = await lockCode(trx, r);
  if (row === undefined) return refused('invalid_grant');
  if (row.redeemed_at !== null) {
    if (row.grant_id !== null) {
      const event: GrantEvent = {
        workspaceId: r.workspaceId,
        grantId: row.grant_id,
        actor: { kind: 'system' },
        requestId: r.deps.requestId,
      };
      await revokeOAuthGrant(trx, event, 'code_reused');
    }
    return refused('invalid_grant');
  }
  if (!matches(row, r)) return refused('invalid_grant');
  if (r.req.resource !== null && r.req.resource !== row.resource) return refused('invalid_target');
  const grantId = await createGrant(trx, r, row);
  await trx
    .updateTable('oauth_codes')
    .set({ redeemed_at: sql`now()`, grant_id: grantId })
    .where('workspace_id', '=', r.workspaceId)
    .where('code_hash', '=', r.hash)
    .execute();
  const family = {
    workspaceId: r.workspaceId,
    grantId,
    familyId: randomUUID(),
    scopes: row.scopes,
  };
  return await issueTokens(trx, r.deps.grantKey, family);
}

export async function redeemCode(deps: OAuthDeps, req: RedeemRequest): Promise<TokenResult> {
  if (!isCode(req.code)) return refused('invalid_grant');
  const client = await findClient(deps.db, req.clientId);
  if (client === null) return refused('invalid_client');
  const hash = hashCode(deps.grantKey, req.code);
  const workspaceId = await codeWorkspace(deps, hash);
  if (workspaceId === null) return refused('invalid_grant');
  const redeeming: Redeeming = { deps, req, client, hash, workspaceId };
  return await deps.db.withTenant(workspaceId, SYSTEM, (trx) => redeemIn(trx, redeeming));
}

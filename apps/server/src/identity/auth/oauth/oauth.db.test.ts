import { createHash, randomBytes } from 'node:crypto';
import { encodePublicId } from '@kronaut/core';
import { createDatabase, type Database } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import type { Hono } from 'hono';
import { sql } from 'kysely';
import { pino } from 'pino';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  BASE,
  createTestInstance,
  createTestUser,
  provisionTestWorkspace,
} from '../../../base/http/testing.ts';
import { installJobQueue } from '../../../infrastructure/jobs/job-queue.ts';
import {
  type FetchedDocument,
  findClient,
  type OAuthClient,
  putDocumentClient,
  registerClient,
} from './clients.ts';
import { storeCode } from './codes.ts';
import { redeemCode } from './redeem.ts';
import { refreshTokens } from './refresh.ts';
import { revokeToken } from './revoke.ts';
import { type IssuedTokens, mcpResource, type OAuthDeps, type TokenResult } from './tokens.ts';

const CLI = { kind: 'cli' } as const;
const REDIRECT = 'https://agent.example.test/callback';
const VERIFIER = randomBytes(32).toString('base64url');
const CHALLENGE = createHash('sha256').update(VERIFIER).digest('base64url');

let test: TestDatabase;
let root: Database;
let db: Database;
let app: Hono;
let deps: OAuthDeps;
let workspaceId: string;
let ownerId: string;
let resource: string;

interface GrantState {
  readonly kind: string;
  readonly revoked: boolean;
}

function newClient(): Promise<OAuthClient> {
  return registerClient(db, { name: 'Chat agent', redirectUris: [REDIRECT] }).then((client) => {
    if (client === null) throw new Error('registration refused');
    return client;
  });
}

function consent(client: OAuthClient, scopes = ['posts:read']): Promise<string> {
  return db.withTenant(workspaceId, { kind: 'user', id: ownerId }, (trx) =>
    storeCode(trx, deps.grantKey, {
      workspaceId,
      sponsorUserId: ownerId,
      oauthClientId: client.id,
      redirectUri: REDIRECT,
      codeChallenge: CHALLENGE,
      resource,
      scopes,
      restricted: false,
      access: { brandIds: [], locationIds: [], accountIds: [] },
    }),
  );
}

function redeem(client: OAuthClient, code: string, verifier = VERIFIER): Promise<TokenResult> {
  return redeemCode(deps, {
    code,
    clientId: client.clientId,
    redirectUri: REDIRECT,
    codeVerifier: verifier,
    resource,
  });
}

function tokensOf(result: TokenResult): IssuedTokens {
  if (!result.ok) throw new Error(`token request refused: ${result.error}`);
  return result.tokens;
}

async function connect(client: OAuthClient, scopes?: string[]): Promise<IssuedTokens> {
  return tokensOf(await redeem(client, await consent(client, scopes)));
}

async function grantsOf(client: OAuthClient): Promise<GrantState[]> {
  const rows = await root.withActor(CLI, (trx) =>
    trx
      .selectFrom('access_grants')
      .select(['kind', 'revoked_at'])
      .where('oauth_client_id', '=', client.id)
      .orderBy('created_at')
      .execute(),
  );
  return rows.map((row) => ({ kind: row.kind, revoked: row.revoked_at !== null }));
}

async function mcp(token: string, method: string, params: object): Promise<Response> {
  return await app.request(mcpResource(BASE, workspaceId), {
    method: 'POST',
    headers: {
      authorization: `Bearer ${token}`,
      accept: 'application/json, text/event-stream',
      'content-type': 'application/json',
      'mcp-protocol-version': '2025-06-18',
    },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
  });
}

async function brands(token: string): Promise<Response> {
  const url = `${BASE}/v1/workspaces/${encodePublicId('workspace', workspaceId)}/brands`;
  return await app.request(url, { headers: { authorization: `Bearer ${token}` } });
}

beforeAll(async () => {
  test = await startTestDatabase();
  root = createDatabase({ connectionString: test.ownerUrl });
  await installJobQueue(test.ownerUrl, root);
  db = createDatabase({ connectionString: test.appUrl });
  const instance = createTestInstance({ db });
  app = instance.app;
  ownerId = await createTestUser(db, 'owner');
  workspaceId = await provisionTestWorkspace(db, ownerId, 'ws-oauth');
  resource = mcpResource(BASE, workspaceId);
  deps = {
    db,
    grantKey: instance.deps.keys.grant,
    origin: BASE,
    requestId: 'req-oauth',
    logger: pino({ level: 'silent' }),
  };
});

afterAll(async () => {
  await db?.destroy();
  await root?.destroy();
  await test?.stop();
});

describe('authorization code', () => {
  it('creates an oauth grant with the consented scopes on redeem', async () => {
    const client = await newClient();
    const tokens = await connect(client, ['posts:read', 'posts:draft']);

    expect(tokens.scope).toBe('posts:read posts:draft');
    expect(tokens.expiresIn).toBe(3600);
    expect(await grantsOf(client)).toEqual([{ kind: 'oauth', revoked: false }]);
  });

  it('revokes the grant when the same code is redeemed twice', async () => {
    const client = await newClient();
    const code = await consent(client);
    tokensOf(await redeem(client, code));

    expect(await redeem(client, code)).toEqual({ ok: false, error: 'invalid_grant' });
    expect(await grantsOf(client)).toEqual([{ kind: 'oauth', revoked: true }]);
  });

  it('refuses a wrong verifier and leaves the code redeemable', async () => {
    const client = await newClient();
    const code = await consent(client);

    const wrong = randomBytes(32).toString('base64url');
    expect(await redeem(client, code, wrong)).toEqual({ ok: false, error: 'invalid_grant' });
    expect((await redeem(client, code)).ok).toBe(true);
  });

  it('refuses an expired code', async () => {
    const client = await newClient();
    const code = await consent(client);
    await root.withActor(CLI, (trx) =>
      trx
        .updateTable('oauth_codes')
        .set({ expires_at: sql`now() - interval '1 second'` })
        .where('client_id', '=', client.id)
        .execute(),
    );

    expect(await redeem(client, code)).toEqual({ ok: false, error: 'invalid_grant' });
    expect(await grantsOf(client)).toEqual([]);
  });

  it('refuses a code redeemed by another client', async () => {
    const client = await newClient();
    const other = await newClient();
    const code = await consent(client);

    expect(await redeem(other, code)).toEqual({ ok: false, error: 'invalid_grant' });
  });

  it('refuses another resource with invalid_target', async () => {
    const client = await newClient();
    const code = await consent(client);
    const result = await redeemCode(deps, {
      code,
      clientId: client.clientId,
      redirectUri: REDIRECT,
      codeVerifier: VERIFIER,
      resource: `${BASE}/v1/workspaces/other/mcp`,
    });

    expect(result).toEqual({ ok: false, error: 'invalid_target' });
  });

  it('revokes the older grant when the same person connects the client again', async () => {
    const client = await newClient();
    await connect(client);
    await connect(client);

    expect(await grantsOf(client)).toEqual([
      { kind: 'oauth', revoked: true },
      { kind: 'oauth', revoked: false },
    ]);
  });

  it('marks the client consented', async () => {
    const client = await newClient();
    await consent(client);
    const row = await root.withActor(CLI, (trx) =>
      trx
        .selectFrom('oauth_clients')
        .select('last_consented_at')
        .where('id', '=', client.id)
        .executeTakeFirstOrThrow(),
    );

    expect(row.last_consented_at).not.toBeNull();
  });
});

describe('concurrent requests', () => {
  it('lets one of two parallel redeems of a code win and revokes its grant', async () => {
    const client = await newClient();
    const code = await consent(client);
    const results = await Promise.all([redeem(client, code), redeem(client, code)]);

    expect(results.filter((result) => result.ok)).toHaveLength(1);
    expect(await grantsOf(client)).toEqual([{ kind: 'oauth', revoked: true }]);
  });

  it('ends the connection when one refresh token is used twice in parallel', async () => {
    const client = await newClient();
    const tokens = await connect(client);
    const request = { refreshToken: tokens.refreshToken, clientId: client.clientId, resource };
    const results = await Promise.all([refreshTokens(deps, request), refreshTokens(deps, request)]);

    expect(results.filter((result) => result.ok)).toHaveLength(1);
    expect(await grantsOf(client)).toEqual([{ kind: 'oauth', revoked: true }]);
  });

  it('leaves one live grant when two consents of one person are redeemed in parallel', async () => {
    const client = await newClient();
    const codes = await Promise.all([consent(client), consent(client)]);
    await Promise.all(codes.map((code) => redeem(client, code)));

    const live = (await grantsOf(client)).filter((grant) => !grant.revoked);
    expect(live).toHaveLength(1);
  });
});

describe('refresh token', () => {
  it('rotates, and a spent refresh token revokes the grant', async () => {
    const client = await newClient();
    const first = await connect(client);
    const request = { clientId: client.clientId, resource };
    const second = tokensOf(
      await refreshTokens(deps, { ...request, refreshToken: first.refreshToken }),
    );

    expect(second.refreshToken).not.toBe(first.refreshToken);
    expect(await refreshTokens(deps, { ...request, refreshToken: first.refreshToken })).toEqual({
      ok: false,
      error: 'invalid_grant',
    });
    expect(await grantsOf(client)).toEqual([{ kind: 'oauth', revoked: true }]);
    expect((await refreshTokens(deps, { ...request, refreshToken: second.refreshToken })).ok).toBe(
      false,
    );
  });

  it('refuses another resource with invalid_target', async () => {
    const client = await newClient();
    const tokens = await connect(client);
    const result = await refreshTokens(deps, {
      refreshToken: tokens.refreshToken,
      clientId: client.clientId,
      resource: `${BASE}/v1/workspaces/other/mcp`,
    });

    expect(result).toEqual({ ok: false, error: 'invalid_target' });
  });

  it('refuses a refresh token sent by another client', async () => {
    const client = await newClient();
    const other = await newClient();
    const tokens = await connect(client);
    const result = await refreshTokens(deps, {
      refreshToken: tokens.refreshToken,
      clientId: other.clientId,
      resource,
    });

    expect(result).toEqual({ ok: false, error: 'invalid_grant' });
    expect(await grantsOf(client)).toEqual([{ kind: 'oauth', revoked: false }]);
  });

  it('refuses an access token as a refresh token', async () => {
    const client = await newClient();
    const tokens = await connect(client);
    const result = await refreshTokens(deps, {
      refreshToken: tokens.accessToken,
      clientId: client.clientId,
      resource,
    });

    expect(result).toEqual({ ok: false, error: 'invalid_grant' });
  });
});

describe('revoke', () => {
  it('revokes the whole grant for a refresh token', async () => {
    const client = await newClient();
    const tokens = await connect(client);
    await revokeToken(deps, { token: tokens.refreshToken, clientId: client.clientId });

    expect(await grantsOf(client)).toEqual([{ kind: 'oauth', revoked: true }]);
    expect((await mcp(tokens.accessToken, 'tools/list', {})).status).toBe(401);
  });

  it('revokes only that token for an access token', async () => {
    const client = await newClient();
    const tokens = await connect(client);
    await revokeToken(deps, { token: tokens.accessToken, clientId: client.clientId });

    expect(await grantsOf(client)).toEqual([{ kind: 'oauth', revoked: false }]);
    expect((await mcp(tokens.accessToken, 'tools/list', {})).status).toBe(401);
  });

  it('ignores a token held by another client', async () => {
    const client = await newClient();
    const other = await newClient();
    const tokens = await connect(client);
    await revokeToken(deps, { token: tokens.refreshToken, clientId: other.clientId });

    expect(await grantsOf(client)).toEqual([{ kind: 'oauth', revoked: false }]);
  });
});

describe('access token audience', () => {
  it('works on the MCP route and the routes its tools run', async () => {
    const client = await newClient();
    const tokens = await connect(client);
    const response = await mcp(tokens.accessToken, 'tools/call', {
      name: 'list_posts',
      arguments: { query: { unscheduled: 'true' } },
    });

    expect(response.status).toBe(200);
    const body = (await response.json()) as { result: { isError?: boolean } };
    expect(body.result.isError).not.toBe(true);
  });

  it('gets 401 on any other route', async () => {
    const client = await newClient();
    const tokens = await connect(client, ['posts:read', 'brands:read']);

    expect((await brands(tokens.accessToken)).status).toBe(401);
  });

  it('never authenticates a refresh token', async () => {
    const client = await newClient();
    const tokens = await connect(client);

    expect((await mcp(tokens.refreshToken, 'tools/list', {})).status).toBe(401);
  });
});

describe('client registration', () => {
  it('refuses a new client while 10,000 never-consented clients exist', async () => {
    await root.withActor(CLI, (trx) =>
      sql`
        insert into oauth_clients (client_id, registration, name, redirect_uris)
        select 'kc_seed_' || n, 'dynamic', 'Seed', array['https://seed.example.test/cb']
          from generate_series(1, 10000) n
      `.execute(trx),
    );

    expect(await registerClient(db, { name: 'Late', redirectUris: [REDIRECT] })).toBeNull();

    await root.withActor(CLI, (trx) =>
      sql`delete from oauth_clients where client_id like 'kc_seed_%'`.execute(trx),
    );
  });

  it('keeps oauth_clients out of the app role', async () => {
    await expect(
      db.withActor(CLI, (trx) => sql`select count(*) from oauth_clients`.execute(trx)),
    ).rejects.toThrow(/permission denied/);
  });
});

describe('client metadata documents', () => {
  it('stores a fetched document and caches it for 24 hours at most', async () => {
    const document: FetchedDocument = {
      clientId: 'https://agent.example.test/oauth/client.json',
      name: 'Document agent',
      redirectUris: [REDIRECT],
      refetchAfter: new Date(Date.now() + 7 * 24 * 3600 * 1000),
    };
    await putDocumentClient(db, document);
    await putDocumentClient(db, { ...document, name: 'Renamed agent' });

    const client = await findClient(db, document.clientId);
    expect(client).toMatchObject({ registration: 'metadata_document', name: 'Renamed agent' });
    const cap = Date.now() + 24 * 3600 * 1000 + 60_000;
    expect(client?.refetchAfter?.getTime()).toBeLessThan(cap);
  });
});

async function backdateCodes(client: OAuthClient, interval: string): Promise<void> {
  await root.withActor(CLI, (trx) =>
    trx
      .updateTable('oauth_codes')
      .set({ expires_at: sql`now() - ${interval}::interval` })
      .where('client_id', '=', client.id)
      .execute(),
  );
}

function purge(): Promise<unknown> {
  return db.withActor({ kind: 'system' }, (trx) =>
    sql`select * from purge_instance_retention(10000)`.execute(trx),
  );
}

describe('code retention', () => {
  it('purges an unredeemed code once it expires', async () => {
    const client = await newClient();
    const code = await consent(client);
    await backdateCodes(client, '1 second');
    await purge();

    expect(await redeem(client, code)).toEqual({ ok: false, error: 'invalid_grant' });
    const left = await root.withActor(CLI, (trx) =>
      trx.selectFrom('oauth_codes').select('id').where('client_id', '=', client.id).execute(),
    );
    expect(left).toEqual([]);
  });

  it('keeps a redeemed code for a day, so a replay still revokes its grant', async () => {
    const client = await newClient();
    const code = await consent(client);
    tokensOf(await redeem(client, code));
    await backdateCodes(client, '1 hour');
    await purge();

    expect(await redeem(client, code)).toEqual({ ok: false, error: 'invalid_grant' });
    expect(await grantsOf(client)).toEqual([{ kind: 'oauth', revoked: true }]);
  });
});

describe('retention', () => {
  it('purges old never-consented clients and expired codes, and keeps consented clients', async () => {
    const idle = await newClient();
    const used = await newClient();
    await connect(used);
    await root.withActor(CLI, (trx) =>
      trx
        .updateTable('oauth_clients')
        .set({ created_at: sql`now() - interval '25 hours'` })
        .where('id', 'in', [idle.id, used.id])
        .execute(),
    );
    await backdateCodes(used, '25 hours');
    await purge();

    const left = await root.withActor(CLI, async (trx) => ({
      clients: await trx
        .selectFrom('oauth_clients')
        .select('id')
        .where('id', 'in', [idle.id, used.id])
        .execute(),
      codes: await trx
        .selectFrom('oauth_codes')
        .select('id')
        .where('client_id', '=', used.id)
        .execute(),
    }));
    expect(left.clients.map((row) => row.id)).toEqual([used.id]);
    expect(left.codes).toEqual([]);
  });
});

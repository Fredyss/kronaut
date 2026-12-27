import { randomUUID } from 'node:crypto';
import { encodePublicId, GRANTABLE_SCOPES, NEVER_GRANTABLE_ACTIONS } from '@kronaut/core';
import { createDatabase, type Database } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import type { EgressResponse, HttpClient } from '@kronaut/egress';
import type { Hono } from 'hono';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  BASE,
  createTestInstance,
  createTestUser,
  expectError,
  loginAs,
  provisionTestWorkspace,
} from '../../../../base/http/testing.ts';
import {
  agentAuthUrl,
  authorizeParams,
  consentAt,
  mcpToolsList,
  pkce,
  REDIRECT,
  redeemAt,
  redirectCode,
  registerAgent,
  STATE,
} from '../testing.ts';
import { mcpResource } from '../tokens.ts';

const CLI = { kind: 'cli' } as const;
const DOCUMENT_ID = 'https://agent.example.test/oauth/client.json';
const KEPT_DOCUMENT_ID = 'https://kept.example.test/oauth/client.json';

let test: TestDatabase;
let root: Database;
let db: Database;
let app: Hono;
let workspaceId: string;
let secondWorkspace: string;
let documentBody: Record<string, unknown>;
let documentFetches = 0;
let whileFetching: () => Promise<void> = async () => undefined;
const cookies: Record<string, string> = {};

const metadataHttp: HttpClient = {
  async request(url) {
    documentFetches++;
    await whileFetching();
    const response: EgressResponse = {
      status: 200,
      headers: new Headers({ 'cache-control': 'max-age=3600' }),
      url: String(url),
      redirected: false,
      bytes: () => Promise.reject(new Error('not used')),
      text: () => Promise.reject(new Error('not used')),
      json: async () => documentBody,
      chunks: () => {
        throw new Error('not used');
      },
      discard: () => undefined,
    };
    return response;
  },
  fetch: () => Promise.reject(new Error('not used')),
};

interface Described {
  readonly client: { readonly name: string; readonly verifiedHost: string | null };
  readonly redirectHost: string;
  readonly loopback: boolean;
  readonly workspace: { readonly id: string; readonly name: string };
  readonly offeredScopes: string[];
  readonly checkedScopes: string[];
  readonly denyUrl: string;
  readonly errorUrl: string | null;
}

function describeAs(label: string, query: Record<string, string>, ws = workspaceId) {
  const url = `${agentAuthUrl(ws, '/request')}?${new URLSearchParams(query).toString()}`;
  return app.request(url, { headers: { cookie: cookies[label] ?? '' } });
}

async function described(query: Record<string, string>): Promise<Described> {
  const response = await describeAs('owner', query);
  expect(response.status).toBe(200);
  return (await response.json()) as Described;
}

function consentAs(label: string, body: Record<string, unknown>, ws = workspaceId) {
  return consentAt(app, cookies[label] ?? '', ws, body);
}

async function request(overrides: Record<string, string> = {}) {
  const clientId = await registerAgent(app);
  const { verifier, challenge } = pkce();
  return {
    clientId,
    verifier,
    query: { ...authorizeParams(clientId, workspaceId, challenge), ...overrides },
  };
}

async function refusedWith(response: Response, path: string, code: string): Promise<void> {
  const error = await expectError(response, 422, 'unprocessable');
  expect(error.details).toEqual([{ path, code }]);
}

async function member(label: string, role: string, restricted = false): Promise<void> {
  const id = await createTestUser(db, label);
  await root.withActor(CLI, (trx) =>
    trx
      .insertInto('memberships')
      .values({
        workspace_id: workspaceId,
        user_id: id,
        role,
        resource_scope: restricted ? 'restricted' : 'workspace',
      })
      .execute(),
  );
  cookies[label] = (await loginAs(app, label)).cookie;
}

beforeAll(async () => {
  test = await startTestDatabase();
  root = createDatabase({ connectionString: test.ownerUrl });
  db = createDatabase({ connectionString: test.appUrl });
  app = createTestInstance({ db, metadataHttp }).app;
  const ownerId = await createTestUser(db, 'owner');
  workspaceId = await provisionTestWorkspace(db, ownerId, 'ws-consent');
  secondWorkspace = await provisionTestWorkspace(db, ownerId, 'ws-consent-two');
  cookies.owner = (await loginAs(app, 'owner')).cookie;
  await member('admin', 'admin');
  await member('editor', 'editor');
  await member('scoped-admin', 'admin', true);
  const outsiderId = await createTestUser(db, 'outsider');
  await provisionTestWorkspace(db, outsiderId, 'ws-consent-outsider');
  cookies.outsider = (await loginAs(app, 'outsider')).cookie;
});

afterAll(async () => {
  await root?.destroy();
  await db?.destroy();
  await test?.stop();
});

describe('the authorize request the consent page shows', () => {
  it('describes a registered client and pre-checks posts:read plus the safe set', async () => {
    const { query } = await request();
    const body = await described(query);

    expect(body).toMatchObject({
      client: { name: 'Chat agent', verifiedHost: null },
      redirectHost: 'chat.example.test',
      loopback: false,
      workspace: { id: encodePublicId('workspace', workspaceId), name: 'ws-consent' },
      offeredScopes: [...GRANTABLE_SCOPES],
      checkedScopes: ['posts:read', 'posts:draft', 'posts:submit'],
      errorUrl: null,
    });
    for (const action of NEVER_GRANTABLE_ACTIONS) expect(body.offeredScopes).not.toContain(action);
    expect(body.denyUrl).toBe(`${REDIRECT}?error=access_denied&state=${STATE}`);
  });

  it('pre-checks only posts:read for a client that asks only for it', async () => {
    const { query } = await request({ scope: 'posts:read' });
    expect((await described(query)).checkedScopes).toEqual(['posts:read']);
  });

  it('flags a loopback redirect, whatever port the native app picked', async () => {
    const clientId = await registerAgent(app, ['http://127.0.0.1/callback']);
    const query = {
      ...authorizeParams(clientId, workspaceId, pkce().challenge),
      redirect_uri: 'http://127.0.0.1:49152/callback',
    };
    expect(await described(query)).toMatchObject({
      loopback: true,
      redirectHost: '127.0.0.1:49152',
    });
  });

  it('answers an unknown client, a foreign redirect and a foreign resource without a redirect', async () => {
    const { query } = await request();
    const cases: [Record<string, string>, string, string][] = [
      [{ client_id: 'kc_00000000000000000000000000000000' }, 'query.client_id', 'unknown_client'],
      [
        { redirect_uri: 'https://evil.example.test/callback' },
        'query.redirect_uri',
        'redirect_mismatch',
      ],
      [{ resource: mcpResource(BASE, secondWorkspace) }, 'query.resource', 'foreign_resource'],
      [
        { resource: mcpResource('https://evil.example.test', workspaceId) },
        'query.resource',
        'foreign_resource',
      ],
    ];
    for (const [change, path, code] of cases) {
      const response = await describeAs('owner', { ...query, ...change });
      const text = await response.clone().text();
      await refusedWith(response, path, code);
      expect(text).not.toContain('chat.example.test');
    }
  });

  it('sends a bad response type or PKCE back to the client only after the target checks pass', async () => {
    const cases: [Record<string, string>, string][] = [
      [{ response_type: 'token' }, 'unsupported_response_type'],
      [{ code_challenge_method: 'plain' }, 'invalid_request'],
      [{ code_challenge: 'short' }, 'invalid_request'],
    ];
    for (const [change, error] of cases) {
      const { query } = await request(change);
      expect((await described(query)).errorUrl).toBe(`${REDIRECT}?error=${error}&state=${STATE}`);
    }
    const { query } = await request();
    const { code_challenge: _dropped, ...noPkce } = query;
    expect((await described(noPkce)).errorUrl).toBe(
      `${REDIRECT}?error=invalid_request&state=${STATE}`,
    );
  });

  it('describes a metadata document client with its verified host, from cache the second time', async () => {
    documentBody = { client_id: DOCUMENT_ID, client_name: 'Doc agent', redirect_uris: [REDIRECT] };
    const query = { ...authorizeParams(DOCUMENT_ID, workspaceId, pkce().challenge) };
    const before = documentFetches;
    expect(await described(query)).toMatchObject({
      client: { name: 'Doc agent', verifiedHost: 'agent.example.test' },
    });
    await described(query);
    expect(documentFetches - before).toBe(1);
  });

  it('refuses a metadata document that names another client_id', async () => {
    const other = 'https://agent.example.test/oauth/other.json';
    documentBody = { client_id: DOCUMENT_ID, redirect_uris: [REDIRECT] };
    const query = authorizeParams(other, workspaceId, pkce().challenge);
    await refusedWith(
      await describeAs('owner', query),
      'query.client_id',
      'client_document_failed',
    );
  });
});

describe('who may consent', () => {
  it('lets owners and admins with the whole workspace, and hides the workspace from outsiders (AUTHZ-01)', async () => {
    const { query } = await request();
    expect((await describeAs('admin', query)).status).toBe(200);
    expect((await consentAs('admin', { ...query, scopes: [] })).status).toBe(200);
    for (const label of ['editor', 'scoped-admin']) {
      await expectError(await describeAs(label, query), 403, 'forbidden');
      await expectError(await consentAs(label, { ...query, scopes: [] }), 403, 'forbidden');
    }
    await expectError(await describeAs('outsider', query), 404, 'not_found');
    await expectError(await consentAs('outsider', { ...query, scopes: [] }), 404, 'not_found');
  });
});

describe('consent submit', () => {
  it('returns the redirect with a code that the token endpoint turns into MCP access', async () => {
    const { query, clientId, verifier } = await request();
    const response = await consentAs('owner', { ...query, scopes: ['posts:draft'] });
    expect(response.status).toBe(200);
    expect(response.headers.get('content-security-policy')).toContain("frame-ancestors 'none'");
    const { redirectUrl } = (await response.json()) as { redirectUrl: string };
    const url = new URL(redirectUrl);
    expect(`${url.origin}${url.pathname}`).toBe(REDIRECT);
    expect(url.searchParams.get('state')).toBe(STATE);

    const tokens = await redeemAt(app, { clientId, code: redirectCode(redirectUrl), verifier });
    expect(tokens.status).toBe(200);
    const body = (await tokens.json()) as { access_token: string; scope: string };
    expect(body.scope).toBe('posts:read posts:draft');
    expect((await mcpToolsList(app, workspaceId, body.access_token)).status).toBe(200);
  });

  it('keeps the verified host of a metadata document client on its connection', async () => {
    documentBody = {
      client_id: KEPT_DOCUMENT_ID,
      client_name: 'Kept agent',
      redirect_uris: [REDIRECT],
    };
    const { verifier, challenge } = pkce();
    const query = authorizeParams(KEPT_DOCUMENT_ID, workspaceId, challenge);
    const { redirectUrl } = (await (await consentAs('owner', { ...query, scopes: [] })).json()) as {
      redirectUrl: string;
    };
    const fields = { clientId: KEPT_DOCUMENT_ID, code: redirectCode(redirectUrl), verifier };
    expect((await redeemAt(app, fields)).status).toBe(200);
    const kept = await root.withActor({ kind: 'system' }, (trx) =>
      trx
        .selectFrom('access_grants')
        .select(['oauth_client_host', 'oauth_redirect_origin'])
        .where('name', '=', 'Kept agent')
        .executeTakeFirstOrThrow(),
    );
    expect(kept).toEqual({
      oauth_client_host: 'kept.example.test',
      oauth_redirect_origin: 'https://chat.example.test',
    });
  });

  it('stores no code without an open session at the save', async () => {
    const clientId = 'https://signed-out.example.test/oauth/client.json';
    documentBody = { client_id: clientId, client_name: 'Late agent', redirect_uris: [REDIRECT] };
    const query = authorizeParams(clientId, workspaceId, pkce().challenge);
    const { cookie } = await loginAs(app, 'owner');
    let signedOut = 0;
    whileFetching = async () => {
      const left = await app.request(`${BASE}/v1/auth/logout`, {
        method: 'POST',
        headers: { cookie, origin: BASE },
      });
      signedOut = left.status;
    };
    try {
      const response = await consentAt(app, cookie, workspaceId, { ...query, scopes: [] });
      await expectError(response, 401, 'unauthenticated');
    } finally {
      whileFetching = async () => undefined;
    }
    expect(signedOut).toBe(204);
  });

  it('always includes posts:read', async () => {
    const { query, clientId, verifier } = await request();
    const { redirectUrl } = (await (await consentAs('owner', { ...query, scopes: [] })).json()) as {
      redirectUrl: string;
    };
    const tokens = await redeemAt(app, { clientId, code: redirectCode(redirectUrl), verifier });
    expect(((await tokens.json()) as { scope: string }).scope).toBe('posts:read');
  });

  it('refuses a scope that can never be granted, and an unknown one', async () => {
    const { query } = await request();
    for (const scope of NEVER_GRANTABLE_ACTIONS) {
      await refusedWith(
        await consentAs('owner', { ...query, scopes: [scope] }),
        'body.scopes',
        'never_grantable',
      );
    }
    await refusedWith(
      await consentAs('owner', { ...query, scopes: ['posts:write'] }),
      'body.scopes',
      'unknown_scope',
    );
  });

  it('checks restricted access as creating an API key does', async () => {
    const { query } = await request();
    const missing = { brandIds: [encodePublicId('brand', randomUUID())] };
    const restricted = { ...query, scopes: [], resourceScope: 'restricted', access: missing };
    await refusedWith(await consentAs('owner', restricted), 'body.access.brandIds', 'not_found');
    const wide = { ...query, scopes: [], access: { brandIds: [] } };
    await refusedWith(await consentAs('owner', wide), 'body.access', 'not_restricted');
  });

  it('refuses a forged submit that swaps the client, the redirect or the PKCE', async () => {
    const { query } = await request();
    const other = await registerAgent(app, ['https://other.example.test/callback']);
    const forged: [Record<string, string>, string, string][] = [
      [{ client_id: other }, 'body.redirect_uri', 'redirect_mismatch'],
      [
        { redirect_uri: 'https://evil.example.test/callback' },
        'body.redirect_uri',
        'redirect_mismatch',
      ],
      [{ client_id: 'kc_ffffffffffffffffffffffffffffffff' }, 'body.client_id', 'unknown_client'],
      [{ code_challenge_method: 'plain' }, 'body.code_challenge', 'invalid_request'],
    ];
    for (const [change, path, code] of forged) {
      await refusedWith(await consentAs('owner', { ...query, ...change, scopes: [] }), path, code);
    }
  });

  it('is 422 when the path workspace is not the one the resource names', async () => {
    const { query } = await request();
    const response = await consentAs('owner', { ...query, scopes: [] }, secondWorkspace);
    await refusedWith(response, 'body.resource', 'foreign_resource');
  });

  it('refuses a cross-site or origin-less submit (CSRF)', async () => {
    const { query } = await request();
    const body = JSON.stringify({ ...query, scopes: [] });
    const stored = () =>
      root.withActor(CLI, async (trx) => {
        const rows = await trx.selectFrom('oauth_codes').select('id').execute();
        return rows.length;
      });
    const before = await stored();
    for (const origin of ['https://evil.example.test', null]) {
      const headers: Record<string, string> = {
        cookie: cookies.owner ?? '',
        'content-type': 'application/json',
        ...(origin === null ? {} : { origin }),
      };
      const response = await app.request(agentAuthUrl(workspaceId, '/consent'), {
        method: 'POST',
        headers,
        body,
      });
      expect(response.status).toBe(403);
    }
    expect(await stored()).toBe(before);
  });
});

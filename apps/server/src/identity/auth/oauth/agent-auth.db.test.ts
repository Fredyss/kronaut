import { createHash, randomBytes } from 'node:crypto';
import { encodePublicId, NEVER_GRANTABLE_ACTIONS } from '@kronaut/core';
import { createDatabase, type Database } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import type { Hono } from 'hono';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { HttpKeys } from '../../../base/http/pipeline/kernel.ts';
import {
  BASE,
  createTestInstance,
  createTestUser,
  provisionTestWorkspace,
} from '../../../base/http/testing.ts';
import { installJobQueue } from '../../../infrastructure/jobs/job-queue.ts';
import { findClient } from './clients.ts';
import { storeCode } from './codes.ts';
import { mcpResource } from './tokens.ts';

const REDIRECT = 'https://chat.example.test/callback';
const VERIFIER = randomBytes(32).toString('base64url');
const FORM = { 'content-type': 'application/x-www-form-urlencoded' };

let test: TestDatabase;
let db: Database;
let app: Hono;
let grantKey: Uint8Array;
let keys: HttpKeys;
let workspaceId: string;
let ownerId: string;
let resource: string;

interface Tokens {
  readonly access_token: string;
  readonly refresh_token: string;
  readonly scope: string;
}

function post(path: string, fields: Record<string, string>, on: Hono = app): Promise<Response> {
  const body = new URLSearchParams(fields).toString();
  return Promise.resolve(on.request(`${BASE}${path}`, { method: 'POST', headers: FORM, body }));
}

async function register(body: object): Promise<Response> {
  return await app.request(`${BASE}/v1/agent-auth/register`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
}

async function registered(): Promise<string> {
  const response = await register({ client_name: 'Chat agent', redirect_uris: [REDIRECT] });
  expect(response.status).toBe(201);
  return ((await response.json()) as { client_id: string }).client_id;
}

async function codeFor(clientId: string): Promise<string> {
  const client = await findClient(db, clientId);
  if (client === null) throw new Error('client not stored');
  return await db.withTenant(workspaceId, { kind: 'user', id: ownerId }, (trx) =>
    storeCode(trx, grantKey, {
      workspaceId,
      sponsorUserId: ownerId,
      oauthClientId: client.id,
      redirectUri: REDIRECT,
      codeChallenge: createHash('sha256').update(VERIFIER).digest('base64url'),
      resource,
      scopes: ['posts:read'],
      restricted: false,
      access: { brandIds: [], locationIds: [], accountIds: [] },
    }),
  );
}

function redeem(clientId: string, code: string): Promise<Response> {
  return post('/v1/agent-auth/token', {
    grant_type: 'authorization_code',
    client_id: clientId,
    code,
    redirect_uri: REDIRECT,
    code_verifier: VERIFIER,
    resource,
  });
}

function refresh(clientId: string, token: string): Promise<Response> {
  return post('/v1/agent-auth/token', {
    grant_type: 'refresh_token',
    client_id: clientId,
    refresh_token: token,
  });
}

async function connected(): Promise<{ clientId: string; tokens: Tokens }> {
  const clientId = await registered();
  const response = await redeem(clientId, await codeFor(clientId));
  expect(response.status).toBe(200);
  return { clientId, tokens: (await response.json()) as Tokens };
}

function mcpCall(token: string, method: string, params: object, on: Hono = app) {
  return on.request(resource, {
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

async function mcpStatus(token: string): Promise<number> {
  return (await mcpCall(token, 'tools/list', {})).status;
}

async function oauthError(response: Response): Promise<string> {
  return ((await response.json()) as { error: string }).error;
}

beforeAll(async () => {
  test = await startTestDatabase();
  db = createDatabase({ connectionString: test.appUrl });
  const root = createDatabase({ connectionString: test.ownerUrl });
  await installJobQueue(test.ownerUrl, root);
  await root.destroy();
  const instance = createTestInstance({ db });
  app = instance.app;
  keys = instance.deps.keys;
  grantKey = keys.grant;
  ownerId = await createTestUser(db, 'owner');
  workspaceId = await provisionTestWorkspace(db, ownerId, 'ws-agent-auth');
  resource = mcpResource(BASE, workspaceId);
});

afterAll(async () => {
  await db?.destroy();
  await test?.stop();
});

describe('discovery (ADR-0088)', () => {
  it("names the resource_metadata URL in MCP's 401, and that document names the MCP URL", async () => {
    const unauthenticated = await app.request(resource, { method: 'POST' });
    expect(unauthenticated.status).toBe(401);
    const metadataUrl = `${BASE}/.well-known/oauth-protected-resource${new URL(resource).pathname}`;
    expect(unauthenticated.headers.get('www-authenticate')).toBe(
      `Bearer realm="kronaut", resource_metadata="${metadataUrl}"`,
    );
    const document = await (await app.request(metadataUrl)).json();
    expect(document).toMatchObject({ resource, authorization_servers: [BASE] });
    const scopes = (document as { scopes_supported: string[] }).scopes_supported;
    expect(scopes).toContain('posts:read');
    for (const action of NEVER_GRANTABLE_ACTIONS) expect(scopes).not.toContain(action);
  });

  it('has no bare protected-resource document and no document for an unknown id', async () => {
    expect((await app.request(`${BASE}/.well-known/oauth-protected-resource`)).status).toBe(404);
    const unknown = `${BASE}/.well-known/oauth-protected-resource/v1/workspaces/ws_nope/mcp`;
    expect((await app.request(unknown)).status).toBe(404);
  });

  it('describes a PKCE-only server for public clients', async () => {
    const response = await app.request(`${BASE}/.well-known/oauth-authorization-server`);
    expect(await response.json()).toMatchObject({
      issuer: BASE,
      authorization_endpoint: `${BASE}/agent-auth/authorize`,
      token_endpoint: `${BASE}/v1/agent-auth/token`,
      registration_endpoint: `${BASE}/v1/agent-auth/register`,
      revocation_endpoint: `${BASE}/v1/agent-auth/revoke`,
      code_challenge_methods_supported: ['S256'],
      token_endpoint_auth_methods_supported: ['none'],
      client_id_metadata_document_supported: true,
    });
  });

  it('refuses a foreign Origin on the endpoints and documents', async () => {
    const token = await app.request(`${BASE}/v1/agent-auth/token`, {
      method: 'POST',
      headers: { ...FORM, origin: 'https://evil.example.test' },
      body: 'grant_type=refresh_token',
    });
    expect(token.status).toBe(403);
    const document = await app.request(`${BASE}/.well-known/oauth-authorization-server`, {
      headers: { origin: 'https://evil.example.test' },
    });
    expect(document.status).toBe(403);
  });
});

describe('dynamic client registration', () => {
  it('registers a public client and grants nothing', async () => {
    const response = await register({ redirect_uris: [REDIRECT] });
    expect(response.status).toBe(201);
    const body = (await response.json()) as Record<string, unknown>;
    expect(body).toMatchObject({
      client_name: 'chat.example.test',
      redirect_uris: [REDIRECT],
      token_endpoint_auth_method: 'none',
    });
    expect(body.client_id).toMatch(/^kc_[0-9a-f]{32}$/);
    expect(body).not.toHaveProperty('client_secret');
    expect(body.grant_types).toEqual(['authorization_code', 'refresh_token']);
    const codeOnly = await register({
      redirect_uris: [REDIRECT],
      grant_types: ['authorization_code'],
    });
    expect(((await codeOnly.json()) as Record<string, unknown>).grant_types).toEqual([
      'authorization_code',
      'refresh_token',
    ]);
  });

  it('answers RFC 7591 errors', async () => {
    const http = await register({ redirect_uris: ['http://chat.example.test/cb'] });
    expect(http.status).toBe(400);
    expect(await oauthError(http)).toBe('invalid_redirect_uri');
    const secret = await register({
      redirect_uris: [REDIRECT],
      token_endpoint_auth_method: 'client_secret_post',
    });
    expect(await oauthError(secret)).toBe('invalid_client_metadata');
    const malformed = await register({ redirect_uris: 'https://chat.example.test/cb' });
    expect(await oauthError(malformed)).toBe('invalid_request');
  });
});

describe('token endpoint', () => {
  it('redeems a code for tokens that work on MCP only', async () => {
    const clientId = await registered();
    const response = await redeem(clientId, await codeFor(clientId));
    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('no-store');
    const tokens = (await response.json()) as Tokens & Record<string, unknown>;
    expect(tokens).toMatchObject({ token_type: 'Bearer', expires_in: 3600, scope: 'posts:read' });
    expect(await mcpStatus(tokens.access_token)).toBe(200);
    const brands = `${BASE}/v1/workspaces/${encodePublicId('workspace', workspaceId)}/brands`;
    const rest = await app.request(brands, {
      headers: { authorization: `Bearer ${tokens.access_token}` },
    });
    expect(rest.status).toBe(401);
  });

  it('rotates the refresh token, and a spent one ends the connection', async () => {
    const { clientId, tokens } = await connected();
    const rotated = await refresh(clientId, tokens.refresh_token);
    expect(rotated.status).toBe(200);
    const next = (await rotated.json()) as Tokens;
    expect(await mcpStatus(next.access_token)).toBe(200);
    const reused = await refresh(clientId, tokens.refresh_token);
    expect(reused.status).toBe(400);
    expect(await oauthError(reused)).toBe('invalid_grant');
    expect(await mcpStatus(next.access_token)).toBe(401);
  });

  it('answers each refusal with an RFC 6749 error', async () => {
    const clientId = await registered();
    const cases: [Record<string, string>, string][] = [
      [{ grant_type: 'password', client_id: clientId }, 'unsupported_grant_type'],
      [{ grant_type: 'authorization_code', client_id: clientId, code: 'x' }, 'invalid_request'],
      [
        { grant_type: 'refresh_token', client_id: 'kc_unknown', refresh_token: 'x' },
        'invalid_client',
      ],
      [
        { grant_type: 'refresh_token', client_id: clientId, refresh_token: 'kro_x' },
        'invalid_grant',
      ],
      [{ grant_type: 'refresh_token' }, 'invalid_request'],
    ];
    for (const [fields, error] of cases) {
      const response = await post('/v1/agent-auth/token', fields);
      expect(response.status, error).toBe(400);
      expect(await oauthError(response)).toBe(error);
    }
    const json = await app.request(`${BASE}/v1/agent-auth/token`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ grant_type: 'refresh_token' }),
    });
    expect(json.status).toBe(400);
    expect(await oauthError(json)).toBe('invalid_request');
  });

  it('refuses a resource other than the consented one', async () => {
    const clientId = await registered();
    const code = await codeFor(clientId);
    const other = `${BASE}/v1/workspaces/${encodePublicId('workspace', ownerId)}/mcp`;
    const response = await post('/v1/agent-auth/token', {
      grant_type: 'authorization_code',
      client_id: clientId,
      code,
      redirect_uri: REDIRECT,
      code_verifier: VERIFIER,
      resource: other,
    });
    expect(await oauthError(response)).toBe('invalid_target');
  });
});

describe('revocation endpoint (RFC 7009)', () => {
  it('revokes the grant for a refresh token and answers 200 for anything', async () => {
    const { clientId, tokens } = await connected();
    const unknown = await post('/v1/agent-auth/revoke', { token: 'kro_x', client_id: clientId });
    expect(unknown.status).toBe(200);
    const revoked = await post('/v1/agent-auth/revoke', {
      token: tokens.refresh_token,
      client_id: clientId,
    });
    expect(revoked.status).toBe(200);
    expect(await mcpStatus(tokens.access_token)).toBe(401);
  });

  it("ignores another client's token", async () => {
    const { tokens } = await connected();
    const other = await registered();
    await post('/v1/agent-auth/revoke', { token: tokens.refresh_token, client_id: other });
    expect(await mcpStatus(tokens.access_token)).toBe(200);
  });
});

describe('Cloudflare Access (ACCESS_EXEMPT_AGENT_AUTH)', () => {
  const access = {
    verify: async (token: string | null) =>
      token === 'good'
        ? ({ ok: true, email: null } as const)
        : ({ ok: false, reason: 'missing' } as const),
  };

  it('lets chat apps reach the agent-auth paths and MCP without an assertion', async () => {
    const open = createTestInstance({ db, access, accessExemptAgentAuth: true }).app;
    const token = await post('/v1/agent-auth/token', { grant_type: 'refresh_token' }, open);
    expect(token.status).toBe(400);
    const metadata = await open.request(`${BASE}/.well-known/oauth-authorization-server`);
    expect(metadata.status).toBe(200);
    expect((await open.request(resource, { method: 'POST' })).status).toBe(401);
    const forged = await open.request(resource, {
      method: 'POST',
      headers: { 'cf-access-jwt-assertion': 'forged' },
    });
    expect(forged.status).toBe(403);
    expect((await open.request(`${BASE}/v1/auth/me`)).status).toBe(403);
  });

  it("runs a chat app's tool calls, whose routes re-enter in-process without an assertion", async () => {
    const { tokens } = await connected();
    const open = createTestInstance({ db, keys, access, accessExemptAgentAuth: true }).app;
    const call = { name: 'list_posts', arguments: { query: { unscheduled: 'true' } } };
    const response = await mcpCall(tokens.access_token, 'tools/call', call, open);
    expect(response.status).toBe(200);
    const body = (await response.json()) as { result: { isError?: boolean } };
    expect(body.result.isError ?? false).toBe(false);
  });

  it('keeps every path behind Access while the setting is off', async () => {
    const closed = createTestInstance({ db, access }).app;
    const token = await post('/v1/agent-auth/token', { grant_type: 'refresh_token' }, closed);
    expect(token.status).toBe(403);
    expect((await closed.request(resource, { method: 'POST' })).status).toBe(403);
  });
});

import { randomUUID } from 'node:crypto';
import { encodePublicId } from '@kronaut/core';
import { createDatabase, type Database } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import type { EgressResponse, HttpClient } from '@kronaut/egress';
import type { Hono } from 'hono';
import { exportJWK, generateKeyPair, SignJWT } from 'jose';
import { pino } from 'pino';
import { Temporal } from 'temporal-polyfill';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  BASE,
  createTestInstance,
  createTestUser,
  errorOf,
  insertTestGrant,
  provisionTestWorkspace,
  randomGrantToken,
} from '../testing.ts';
import { ACCESS_HEADER, type AccessVerifier, createAccessVerifier } from './access.ts';

const AUD = 'aud-service-token-0123';
const TEAM = 'kronaut-test.cloudflareaccess.com';
const ISS = `https://${TEAM}`;
const NOW = Temporal.Now.instant();
const NOW_S = Math.floor(NOW.epochMilliseconds / 1000);

type KeyPair = Awaited<ReturnType<typeof generateKeyPair>>;

let test: TestDatabase;
let db: Database;
let app: Hono;
let pair: KeyPair;
let verifier: AccessVerifier;
let workspace: string;
let grantToken: string;

function certs(body: unknown): HttpClient {
  const raw = new TextEncoder().encode(JSON.stringify(body));
  const response: EgressResponse = {
    status: 200,
    headers: new Headers(),
    url: `${ISS}/cdn-cgi/access/certs`,
    redirected: false,
    bytes: async () => raw,
    text: async () => new TextDecoder().decode(raw),
    json: async () => body,
    async *chunks() {
      yield raw;
    },
    discard() {},
  };
  return {
    request: async () => response,
    fetch: () => Promise.reject(new Error('fetch is not used')),
  };
}

function serviceAssertion(aud = AUD): Promise<string> {
  return new SignJWT({ type: 'app', common_name: 'machine-client.access', sub: '' })
    .setProtectedHeader({ alg: 'RS256', kid: 'k1' })
    .setAudience([aud])
    .setIssuer(ISS)
    .setIssuedAt(NOW_S - 10)
    .setExpirationTime(NOW_S + 300)
    .sign(pair.privateKey);
}

interface Call {
  readonly method: 'GET' | 'POST';
  readonly path: string;
  readonly assertion: string;
  readonly key?: string;
  readonly body?: unknown;
}

async function call({ method, path, assertion, key, body }: Call): Promise<Response> {
  const headers: Record<string, string> = { [ACCESS_HEADER]: assertion };
  if (key !== undefined) headers.authorization = `Bearer ${key}`;
  if (method === 'POST') {
    headers['idempotency-key'] = randomUUID();
    headers['content-type'] = 'application/json';
  }
  const url = `${BASE}/v1/workspaces/${workspace}${path}`;
  if (body === undefined) return await app.request(url, { method, headers });
  return await app.request(url, { method, headers, body: JSON.stringify(body) });
}

beforeAll(async () => {
  test = await startTestDatabase();
  db = createDatabase({ connectionString: test.appUrl });
  pair = await generateKeyPair('RS256', { extractable: true });
  const jwk = { ...(await exportJWK(pair.publicKey)), kid: 'k1', alg: 'RS256', use: 'sig' };
  verifier = createAccessVerifier({
    aud: AUD,
    teamDomain: TEAM,
    http: certs({ keys: [jwk] }),
    logger: pino({ level: 'silent' }),
    now: () => NOW,
  });
  await verifier.refresh();
  const instance = createTestInstance({ db, access: verifier, clock: () => NOW });
  app = instance.app;
  const ownerId = await createTestUser(db, 'owner');
  const workspaceId = await provisionTestWorkspace(db, ownerId, 'ws-service-token');
  workspace = encodePublicId('workspace', workspaceId);
  grantToken = randomGrantToken();
  await db.withTenant(workspaceId, { kind: 'user', id: ownerId }, (trx) =>
    insertTestGrant(trx, instance.deps.keys.grant, grantToken, {
      workspaceId,
      sponsorUserId: ownerId,
      scopes: ['brands:read', 'posts:read'],
    }),
  );
});

afterAll(async () => {
  verifier?.stop();
  await db?.destroy();
  await test?.stop();
});

describe('Cloudflare Access service token', () => {
  it('lets a service token assertion with an API key through to the grant route', async () => {
    const response = await call({
      method: 'GET',
      path: '/brands',
      assertion: await serviceAssertion(),
      key: grantToken,
    });
    expect(response.status).toBe(200);
  });

  it('authenticates nobody on its own', async () => {
    const assertion = await serviceAssertion();
    const response = await call({ method: 'GET', path: '/brands', assertion });
    expect(response.status).toBe(401);
    expect((await errorOf(response)).code).toBe('unauthenticated');
  });

  it('never reaches the human-only routes, with or without an API key', async () => {
    const assertion = await serviceAssertion();
    const requestId = encodePublicId('approvalRequest', randomUUID());
    const humanOnly: Call[] = [
      {
        method: 'POST',
        path: `/approval-requests/${requestId}/decisions`,
        assertion,
        body: { decision: 'approve' },
      },
      { method: 'POST', path: '/channels/connect', assertion, body: { provider: 'bluesky' } },
    ];
    for (const route of humanOnly) {
      for (const key of [undefined, grantToken]) {
        const response = await call(key === undefined ? route : { ...route, key });
        expect(response.status, `${route.path} key=${key !== undefined}`).toBe(401);
      }
    }
  });

  it('rejects an assertion for another application even with a valid API key', async () => {
    const response = await call({
      method: 'GET',
      path: '/brands',
      assertion: await serviceAssertion('another-aud'),
      key: grantToken,
    });
    expect(response.status).toBe(403);
    expect((await errorOf(response)).code).toBe('forbidden');
  });
});

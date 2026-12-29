import { randomUUID } from 'node:crypto';
import { encodePublicId } from '@kronaut/core';
import { createDatabase, type Database } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import type { Hono } from 'hono';
import { sql } from 'kysely';
import { Temporal } from 'temporal-polyfill';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  BASE,
  createTestInstance,
  createTestUser,
  errorOf,
  insertTestGrant,
  loginAs,
  provisionTestWorkspace,
  randomGrantToken,
} from '../testing.ts';

const LIMIT = 3;
const DEFAULT_LIMIT = 600;
const ADDRESS = '203.0.113.50';

let test: TestDatabase;
let db: Database;
let root: Database;
let app: Hono;
let workspace: string;
let token: string;
let pausedToken: string;
let cookie: string;
let now = Temporal.Now.instant();

async function send(
  path: 'brands' | 'mcp',
  headers: Record<string, string>,
  ip = ADDRESS,
): Promise<Response> {
  const mcp = path === 'mcp';
  return await app.request(`${BASE}/v1/workspaces/${workspace}/${path}`, {
    method: mcp ? 'POST' : 'GET',
    headers: {
      ...headers,
      'cf-connecting-ip': ip,
      ...(mcp
        ? { 'content-type': 'application/json', accept: 'application/json, text/event-stream' }
        : {}),
    },
    ...(mcp ? { body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' }) } : {}),
  });
}

function bearer(value: string): Record<string, string> {
  return { authorization: `Bearer ${value}` };
}

async function wrong(path: 'brands' | 'mcp', ip = ADDRESS): Promise<number> {
  return (await send(path, bearer(randomGrantToken()), ip)).status;
}

async function exhaust(path: 'brands' | 'mcp'): Promise<void> {
  for (let i = 0; i < LIMIT; i++) expect(await wrong(path)).toBe(401);
}

beforeAll(async () => {
  test = await startTestDatabase();
  root = createDatabase({ connectionString: test.ownerUrl });
  db = createDatabase({ connectionString: test.appUrl });
  const instance = createTestInstance({
    db,
    clock: () => now,
    rateLimits: { grantPerMinute: 1000, publicPerMinute: 1000, refusedKeysPerMinute: LIMIT },
    trustCloudflareIp: true,
  });
  app = instance.app;
  const label = `owner-${randomUUID().slice(0, 8)}`;
  const ownerId = await createTestUser(db, label);
  const workspaceId = await provisionTestWorkspace(db, ownerId, 'ws-refused');
  workspace = encodePublicId('workspace', workspaceId);
  cookie = (await loginAs(app, label)).cookie;
  const addKey = (value: string): Promise<string> =>
    db.withTenant(workspaceId, { kind: 'user', id: ownerId }, (trx) =>
      insertTestGrant(trx, instance.deps.keys.grant, value, {
        workspaceId,
        sponsorUserId: ownerId,
        scopes: ['brands:read', 'posts:read'],
      }),
    );
  token = randomGrantToken();
  await addKey(token);
  pausedToken = randomGrantToken();
  const pausedId = await addKey(pausedToken);
  await root.withActor({ kind: 'cli' }, async (trx) => {
    // trg_restore_pause_guard lets only a restore set the pause.
    await sql`set local session_replication_role = replica`.execute(trx);
    const paused = await trx
      .updateTable('access_grants')
      .set({ paused_at: sql<Date>`now()` })
      .where('id', '=', pausedId)
      .executeTakeFirst();
    expect(paused.numUpdatedRows).toBe(1n);
  });
});

beforeEach(() => {
  now = now.add({ minutes: 2 });
});

afterAll(async () => {
  await db?.destroy();
  await root?.destroy();
  await test?.stop();
});

describe('refused keys per address (RL-04)', () => {
  it('answers 429 with Retry-After on MCP, for that address alone', async () => {
    await exhaust('mcp');
    const limited = await send('mcp', bearer(randomGrantToken()));
    expect(limited.status).toBe(429);
    expect(Number(limited.headers.get('retry-after'))).toBeGreaterThanOrEqual(1);
    expect(limited.headers.get('www-authenticate')).toBeNull();
    expect((await errorOf(limited)).code).toBe('rate_limited');
    expect(await wrong('mcp', '203.0.113.51')).toBe(401);
  });

  it('shares one budget over REST and MCP and stops a good key there too', async () => {
    await exhaust('brands');
    expect(await wrong('mcp')).toBe(429);
    expect((await send('mcp', bearer(token))).status).toBe(429);
    expect((await send('mcp', bearer(token), '203.0.113.52')).status).toBe(200);
  });

  it('lets a good key through any number of times', async () => {
    for (let i = 0; i < LIMIT * 3; i++) {
      expect((await send('mcp', bearer(token))).status).toBe(200);
    }
    await exhaust('mcp');
  });

  it('does not count a key in a restore pause', async () => {
    for (let i = 0; i < LIMIT * 3; i++) {
      expect((await send('mcp', bearer(pausedToken))).status).toBe(403);
    }
    await exhaust('mcp');
  });

  it('allows 600 a minute by default', async () => {
    const { app: byDefault } = createTestInstance({
      db,
      clock: () => now,
      rateLimits: { grantPerMinute: 1000, publicPerMinute: 1000 },
      trustCloudflareIp: true,
    });
    const refusedOnce = async (): Promise<number> => {
      const headers = { authorization: 'Basic eDp5', 'cf-connecting-ip': ADDRESS };
      return (await byDefault.request(`${BASE}/v1/workspaces/${workspace}/brands`, { headers }))
        .status;
    };
    const first = await Promise.all(Array.from({ length: DEFAULT_LIMIT }, refusedOnce));
    expect(new Set(first)).toEqual(new Set([401]));
    expect(await refusedOnce()).toBe(429);
  });

  it('does not count a request without a key', async () => {
    for (let i = 0; i < LIMIT * 3; i++) expect((await send('mcp', {})).status).toBe(401);
    await exhaust('mcp');
  });

  it('counts an Authorization header that is no API key', async () => {
    for (let i = 0; i < LIMIT; i++) {
      expect((await send('brands', { authorization: 'Basic eDp5' })).status).toBe(401);
    }
    expect(await wrong('brands')).toBe(429);
  });

  it('leaves a signed-in person at the same address alone', async () => {
    await exhaust('brands');
    const answer = await send('brands', { cookie, ...bearer(randomGrantToken()) });
    expect(answer.status).toBe(200);
  });
});

import { encodePublicId } from '@kronaut/core';
import { createDatabase, type Database } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import type { Hono } from 'hono';
import { sql } from 'kysely';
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
  requestAs,
} from '../testing.ts';
import { grantBucketKey } from './limit.ts';

const CLI = { kind: 'cli' } as const;
const GRANT_LIMIT = 3;
const PUBLIC_LIMIT = 2;
const REGISTER_LIMIT = 3;
const TOKEN_LIMIT = 4;

let test: TestDatabase;
let root: Database;
let db: Database;
let app: Hono;
let instanceGrantKey: Uint8Array;
let workspaceId: string;
let ownerId: string;
let cookie: string;

function brands(): string {
  return `${BASE}/v1/workspaces/${encodePublicId('workspace', workspaceId)}/brands`;
}

async function grant(perMinute: number | null = null): Promise<{ id: string; token: string }> {
  const token = randomGrantToken();
  const id = await db.withTenant(workspaceId, { kind: 'user', id: ownerId }, async (trx) => {
    const inserted = await insertTestGrant(trx, instanceGrantKey, token, {
      workspaceId,
      sponsorUserId: ownerId,
      scopes: ['brands:read'],
    });
    if (perMinute !== null) {
      await trx
        .updateTable('access_grants')
        .set({ rate_limit_per_min: perMinute })
        .where('id', '=', inserted)
        .execute();
    }
    return inserted;
  });
  return { id, token };
}

function withKey(token: string) {
  return requestAs(app, { bearer: token }, { method: 'GET', url: brands() });
}

async function login(ip: string, extra: Record<string, string> = {}): Promise<Response> {
  return await app.request(`${BASE}/v1/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'cf-connecting-ip': ip, ...extra },
    body: JSON.stringify({ email: 'nobody@example.test', password: 'wrong password' }),
  });
}

async function deletion(ip: string): Promise<Response> {
  return await app.request(`${BASE}/v1/meta/facebook/deletion`, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded', 'cf-connecting-ip': ip },
    body: 'signed_request=CANARY_unsigned.payload',
  });
}

async function agentAuth(path: string, ip: string | null): Promise<Response> {
  const from: Record<string, string> = ip === null ? {} : { 'cf-connecting-ip': ip };
  const registering = path === 'register';
  return await app.request(`${BASE}/v1/agent-auth/${path}`, {
    method: 'POST',
    headers: {
      'content-type': registering ? 'application/json' : 'application/x-www-form-urlencoded',
      ...from,
    },
    body: registering
      ? JSON.stringify({ redirect_uris: ['https://chat.example.test/cb'] })
      : 'grant_type=refresh_token',
  });
}

async function statuses(count: number, send: () => Promise<Response>): Promise<number[]> {
  const seen: number[] = [];
  for (let i = 0; i < count; i++) seen.push((await send()).status);
  return seen;
}

beforeAll(async () => {
  test = await startTestDatabase();
  root = createDatabase({ connectionString: test.ownerUrl });
  db = createDatabase({ connectionString: test.appUrl });
  const instance = createTestInstance({
    db,
    rateLimits: {
      grantPerMinute: GRANT_LIMIT,
      publicPerMinute: PUBLIC_LIMIT,
      familyPerMinute: { agent_register: REGISTER_LIMIT, agent_token: TOKEN_LIMIT },
    },
    trustCloudflareIp: true,
  });
  app = instance.app;
  instanceGrantKey = instance.deps.keys.grant;
  ownerId = await createTestUser(db, 'owner');
  workspaceId = await provisionTestWorkspace(db, ownerId, 'ws-rate');
  cookie = (await loginAs(app, 'owner')).cookie;
});

beforeEach(async () => {
  await root.withActor(CLI, (trx) => trx.deleteFrom('rate_buckets').execute());
});

afterAll(async () => {
  await root?.destroy();
  await db?.destroy();
  await test?.stop();
});

describe('per-grant limit (RL-01)', () => {
  it('answers 429 with Retry-After past the limit, one bucket per key', async () => {
    const first = await grant();
    const second = await grant();
    expect(await statuses(GRANT_LIMIT, () => withKey(first.token))).toEqual([200, 200, 200]);
    const limited = await withKey(first.token);
    expect(limited.status).toBe(429);
    expect(Number(limited.headers.get('retry-after'))).toBeGreaterThanOrEqual(1);
    const error = await errorOf(limited);
    expect(error.code).toBe('rate_limited');
    expect((await withKey(second.token)).status).toBe(200);
  });

  it("uses the key's own rate_limit_per_min and refills over time", async () => {
    const slow = await grant(1);
    expect(await statuses(2, () => withKey(slow.token))).toEqual([200, 429]);
    await root.withActor(CLI, async (trx) => {
      // trg_set_updated_at would reset the shifted time to now().
      await sql`set local session_replication_role = replica`.execute(trx);
      await trx
        .updateTable('rate_buckets')
        .set({ updated_at: sql`updated_at - interval '61 seconds'` })
        .where('key', '=', grantBucketKey(slow.id))
        .execute();
    });
    expect((await withKey(slow.token)).status).toBe(200);
  });

  it('leaves signed-in members alone', async () => {
    const seen = await statuses(GRANT_LIMIT + 2, () =>
      requestAs(app, { cookie }, { method: 'GET', url: brands() }),
    );
    expect(seen.every((status) => status === 200)).toBe(true);
  });
});

describe('per-IP limit on public routes (RL-02)', () => {
  it('limits by the Cloudflare client address and ignores X-Forwarded-For', async () => {
    const seen = await statuses(PUBLIC_LIMIT, () => login('203.0.113.7'));
    expect(seen).not.toContain(429);
    const spoofed = await login('203.0.113.7', { 'x-forwarded-for': '198.51.100.1' });
    expect(spoofed.status).toBe(429);
    expect(spoofed.headers.get('retry-after')).not.toBeNull();
    expect((await login('203.0.113.8')).status).not.toBe(429);
  });

  it('keeps one bucket per route family and leaves probes out (ADR-0057)', async () => {
    const ip = '203.0.113.9';
    await statuses(PUBLIC_LIMIT, () => login(ip));
    expect((await login(ip)).status).toBe(429);
    const seen = await statuses(PUBLIC_LIMIT + 1, () => deletion(ip));
    expect(seen.slice(0, PUBLIC_LIMIT)).not.toContain(429);
    expect(seen[PUBLIC_LIMIT]).toBe(429);
    const health = await app.request(`${BASE}/healthz`, { headers: { 'cf-connecting-ip': ip } });
    expect(health.status).toBe(200);
  });

  it('counts both callback addresses of a connect in one bucket, apart from the other public routes', async () => {
    const ip = '203.0.113.77';
    const back = (path: string) =>
      app.request(`${BASE}/v1/oauth/${path}`, { headers: { 'cf-connecting-ip': ip } });
    expect((await back('discord/callback')).status).not.toBe(429);
    expect((await back('mastodon/callback/social.example.org')).status).not.toBe(429);
    expect((await back('mastodon/callback/social.example.org')).status).toBe(429);
    expect((await back('discord/callback')).status).toBe(429);
    expect((await login(ip)).status).not.toBe(429);
  });

  it('counts sign-ins with a passkey with those by password (AUTH-07)', async () => {
    const headers = { 'cf-connecting-ip': '203.0.113.11', origin: BASE };
    for (const path of ['/options', '']) {
      const passkey = () =>
        Promise.resolve(
          app.request(`${BASE}/v1/auth/login/passkey${path}`, { method: 'POST', headers }),
        );
      expect(await statuses(1, passkey)).not.toContain(429);
      await statuses(PUBLIC_LIMIT, () => login('203.0.113.11'));
      expect((await passkey()).status).toBe(429);
      await root.withActor(CLI, (trx) => trx.deleteFrom('rate_buckets').execute());
    }
  });

  it('shares one bucket per IPv6 /64 and stores no address', async () => {
    await statuses(PUBLIC_LIMIT, () => login('2001:db8:1:2::1'));
    expect((await login('2001:db8:1:2:ffff::9')).status).toBe(429);
    expect((await login('2001:db8:1:3::1')).status).not.toBe(429);
    await deletion('203.0.113.30');
    const keys = await root.withActor(CLI, (trx) =>
      trx.selectFrom('rate_buckets').select('key').where('key', 'like', 'endpoint:ip:%').execute(),
    );
    expect(keys.length).toBeGreaterThan(0);
    for (const { key } of keys) expect(key).toMatch(/^endpoint:ip:(auth|meta):[0-9a-f]{32}$/);
  });
});

describe('the sign-up family (ADR-0127)', () => {
  it('counts both sign-up routes together, apart from signing in', async () => {
    const ip = '203.0.113.21';
    const signUp = async (method: string) =>
      await app.request(`${BASE}/v1/auth/sign-up`, {
        method,
        headers: { 'content-type': 'application/json', 'cf-connecting-ip': ip, origin: BASE },
        ...(method === 'POST' ? { body: '{}' } : {}),
      });
    await statuses(PUBLIC_LIMIT + 1, () => login(ip));
    expect(await statuses(PUBLIC_LIMIT - 1, () => signUp('GET'))).not.toContain(429);
    expect((await signUp('POST')).status).not.toBe(429);
    expect((await signUp('GET')).status).toBe(429);
  });
});

describe('agent sign-in families (ADR-0088)', () => {
  it('sizes register and token per family, apart from the other public routes', async () => {
    const ip = '203.0.113.20';
    await statuses(PUBLIC_LIMIT, () => login(ip));
    const registers = await statuses(REGISTER_LIMIT + 1, () => agentAuth('register', ip));
    expect(registers).toEqual([201, 201, 201, 429]);
    const tokens = await statuses(TOKEN_LIMIT + 1, () => agentAuth('token', ip));
    expect(tokens.slice(0, TOKEN_LIMIT)).not.toContain(429);
    expect(tokens[TOKEN_LIMIT]).toBe(429);
    const revoke = await agentAuth('revoke', ip);
    expect(revoke.status).toBe(429);
    expect(revoke.headers.get('retry-after')).not.toBeNull();
    expect(((await revoke.json()) as { error: unknown }).error).toBe('rate_limited');
  });

  it('caps register instance-wide when the client address is unknown, and nothing else', async () => {
    const registers = await statuses(REGISTER_LIMIT + 1, () => agentAuth('register', null));
    expect(registers).toEqual([201, 201, 201, 429]);
    const tokens = await statuses(TOKEN_LIMIT + 1, () => agentAuth('token', null));
    expect(tokens).not.toContain(429);
  });
});

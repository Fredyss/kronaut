import { createDatabase, type Database } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import type { Hono } from 'hono';
import { sql } from 'kysely';
import { pino } from 'pino';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  BASE,
  createTestInstance,
  createTestUser,
  errorOf,
  PASSWORD,
} from '../../base/http/testing.ts';

const CLI = { kind: 'cli' } as const;
const OWNER = 'owner@example.test';
const NOBODY = 'nobody@example.test';
const HOME = '203.0.113.7';
const AWAY = '198.51.100.20';

let test: TestDatabase;
let root: Database;
let db: Database;
let app: Hono;
let ownerId: string;

interface Guess {
  readonly email?: string;
  readonly password?: string;
  readonly ip?: string | null;
  readonly on?: Hono;
}

async function login(guess: Guess = {}) {
  const { email = OWNER, password = 'wrong password', ip = HOME, on = app } = guess;
  return await on.request(`${BASE}/v1/auth/login`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      ...(ip === null ? {} : { 'cf-connecting-ip': ip }),
    },
    body: JSON.stringify({ email, password }),
  });
}

async function statuses(count: number, guess: Guess = {}): Promise<number[]> {
  const seen: number[] = [];
  for (let i = 0; i < count; i++) seen.push((await login(guess)).status);
  return seen;
}

function signIn(ip: string | null = HOME) {
  return login({ password: PASSWORD, ip });
}

async function elapse(seconds: number): Promise<void> {
  const moved = await root.withActor(CLI, (trx) =>
    sql`
      update rate_buckets set
        blocked_until = blocked_until - make_interval(secs => ${seconds}),
        window_start = window_start - make_interval(secs => ${seconds})
      where key like 'endpoint:login:%'
    `.execute(trx),
  );
  expect(Number(moved.numAffectedRows)).toBeGreaterThan(0);
}

async function accountAt(count: number): Promise<void> {
  const set = await root.withActor(CLI, (trx) =>
    sql`
      update rate_buckets set tokens = ${count} where key like 'endpoint:login:account:%'
    `.execute(trx),
  );
  expect(Number(set.numAffectedRows)).toBe(1);
}

function counters() {
  return root.withActor(CLI, (trx) =>
    trx
      .selectFrom('rate_buckets')
      .selectAll()
      .where('key', 'like', 'endpoint:login:%')
      .orderBy('key')
      .execute(),
  );
}

async function waitFor(counter: 'pair' | 'account', seconds: number): Promise<void> {
  const set = await root.withActor(CLI, (trx) =>
    sql`
      update rate_buckets set blocked_until = now() + make_interval(secs => ${seconds})
      where key like ${`endpoint:login:${counter}:%`}
    `.execute(trx),
  );
  expect(Number(set.numAffectedRows)).toBe(1);
}

async function failedEvents(): Promise<number> {
  const { n } = await root.withActor(CLI, (trx) =>
    trx
      .selectFrom('security_events')
      .select((eb) => eb.fn.countAll<string>().as('n'))
      .where('kind', '=', 'auth.login_failed')
      .executeTakeFirstOrThrow(),
  );
  return Number(n);
}

function retryAfter(response: Response): number {
  return Number(response.headers.get('retry-after'));
}

beforeAll(async () => {
  test = await startTestDatabase();
  root = createDatabase({ connectionString: test.ownerUrl });
  db = createDatabase({ connectionString: test.appUrl });
  app = createTestInstance({ db, trustCloudflareIp: true }).app;
  ownerId = await createTestUser(db, 'owner');
});

beforeEach(async () => {
  await root.withActor(CLI, (trx) => trx.deleteFrom('rate_buckets').execute());
});

afterAll(async () => {
  await root?.destroy();
  await db?.destroy();
  await test?.stop();
});

describe('sign-in attempts from one address (RL-03)', () => {
  it('refuses the sixth attempt with Retry-After, also with the right password', async () => {
    expect(await statuses(5)).toEqual([401, 401, 401, 401, 401]);
    const events = await failedEvents();
    const refused = await signIn();
    expect(refused.status).toBe(429);
    expect((await errorOf(refused)).code).toBe('rate_limited');
    expect(retryAfter(refused)).toBeGreaterThanOrEqual(1);
    expect(retryAfter(refused)).toBeLessThanOrEqual(2);
    expect(refused.headers.getSetCookie()).toEqual([]);
    expect(await failedEvents()).toBe(events);
  });

  it('signs in once the wait is over and starts again from zero', async () => {
    await statuses(5);
    await elapse(2);
    expect((await signIn()).status).toBe(200);
    expect(await statuses(4)).toEqual([401, 401, 401, 401]);
    expect((await signIn()).status).toBe(200);
  });

  it('makes the wait longer with each wrong password, never with a refused attempt', async () => {
    await statuses(5);
    await elapse(2);
    expect((await login()).status).toBe(401);
    const first = retryAfter(await login());
    expect(first).toBeGreaterThan(2);
    expect(first).toBeLessThanOrEqual(4);
    expect(await statuses(10)).not.toContain(401);
    expect(retryAfter(await login())).toBeLessThanOrEqual(first);
  });

  it('forgets after 24 hours without a counted attempt', async () => {
    await statuses(4);
    await elapse(24 * 60 * 60 - 60);
    expect((await login()).status).toBe(401);
    expect((await login()).status).toBe(429);
    await elapse(24 * 60 * 60);
    expect(await statuses(5)).toEqual([401, 401, 401, 401, 401]);
  });

  it('counts IPv6 by /64', async () => {
    await statuses(5, { ip: '2001:db8:1:2::1' });
    expect((await signIn('2001:db8:1:2:ffff::9')).status).toBe(429);
    expect((await signIn('2001:db8:1:3::1')).status).toBe(200);
  });

  it('lets at most five of 20 parallel guesses reach the password check', async () => {
    const answers = await Promise.all(Array.from({ length: 20 }, () => login()));
    const seen = answers.map((answer) => answer.status);
    expect(seen.filter((status) => status === 401)).toHaveLength(5);
    expect(seen.filter((status) => status === 429)).toHaveLength(15);
  });
});

describe('sign-in attempts on one account (RL-03)', () => {
  it('does not hold up another address after one address was stopped', async () => {
    await statuses(8);
    expect((await signIn(AWAY)).status).toBe(200);
  });

  it('holds up every address after 100 in an hour', async () => {
    await login();
    await accountAt(99);
    expect((await login({ ip: '198.51.100.1' })).status).toBe(401);
    expect((await signIn(AWAY)).status).toBe(429);
    await elapse(2);
    expect((await signIn(AWAY)).status).toBe(200);
  });

  it('keeps counting addresses that were guessing before the person signed in', async () => {
    await statuses(5);
    await accountAt(99);
    expect((await signIn(AWAY)).status).toBe(200);
    await elapse(2);
    expect((await login()).status).toBe(401);
    await accountAt(99);
    await elapse(4);
    expect((await login()).status).toBe(401);
    expect((await signIn('198.51.100.2')).status).toBe(429);
  });

  it('starts again an hour after the first attempt it counted', async () => {
    await login();
    await elapse(30 * 60);
    await login();
    await accountAt(99);
    await elapse(30 * 60);
    expect((await login({ ip: AWAY })).status).toBe(401);
    expect((await signIn('198.51.100.3')).status).toBe(200);
  });

  it('counts only the account when the client address is unknown', async () => {
    expect(await statuses(7, { ip: null })).not.toContain(429);
    await accountAt(99);
    expect((await login({ ip: null })).status).toBe(401);
    expect((await signIn(null)).status).toBe(429);
  });
});

describe('attempts that never reach the count (RL-03)', () => {
  it('leaves the counters alone when the body fails the schema', async () => {
    await login();
    const before = await counters();
    expect(before).toHaveLength(2);
    expect((await login({ password: '' })).status).toBe(400);
    expect(await counters()).toEqual(before);
  });

  it('leaves the counters alone past the limit per client address', async () => {
    const limited = createTestInstance({
      db,
      trustCloudflareIp: true,
      rateLimits: { grantPerMinute: 1_000_000, publicPerMinute: 1 },
    }).app;
    expect((await login({ on: limited })).status).toBe(401);
    const before = await counters();
    expect(before).toHaveLength(2);
    expect((await login({ on: limited })).status).toBe(429);
    expect(await counters()).toEqual(before);
  });

  it('answers with the longer wait when both counters wait', async () => {
    await statuses(5);
    for (const [longer, shorter] of [
      ['pair', 'account'],
      ['account', 'pair'],
    ] as const) {
      await waitFor(longer, 50);
      await waitFor(shorter, 10);
      const wait = retryAfter(await login());
      expect(wait).toBeGreaterThan(45);
      expect(wait).toBeLessThanOrEqual(50);
    }
  });
});

describe('what an attempt gives away (RL-03)', () => {
  it('logs neither the password nor the email (SEC-01)', async () => {
    const lines: string[] = [];
    const logger = pino({ level: 'debug' }, { write: (line: string) => lines.push(line) });
    const on = createTestInstance({ db, trustCloudflareIp: true, logger }).app;
    const guess = { on, email: 'canary-5d1e@example.test', password: 'canary-77c2 passphrase' };
    expect(await statuses(6, guess)).toEqual([401, 401, 401, 401, 401, 429]);
    const seen = `${lines.join('')}${JSON.stringify(await counters())}`;
    expect(seen).not.toContain('canary-');
  });

  it('treats an email that no account has the same at every step', async () => {
    for (let i = 0; i < 6; i++) {
      const known = await login({ ip: HOME });
      const unknown = await login({ ip: HOME, email: NOBODY });
      expect(unknown.status).toBe(known.status);
      expect(retryAfter(unknown)).toBe(retryAfter(known));
      const [a, b] = [await errorOf(known), await errorOf(unknown)];
      expect({ code: b.code, message: b.message }).toEqual({ code: a.code, message: a.message });
    }
    expect((await login({ email: NOBODY })).status).toBe(429);
  });

  it('stores neither the email nor the address', async () => {
    await login();
    const rows = await counters();
    expect(rows).toHaveLength(2);
    for (const row of rows) {
      expect(row.key).toMatch(/^endpoint:login:(pair|account):[0-9a-f]{32}$/);
    }
    expect(JSON.stringify(rows)).not.toContain(HOME);
  });

  it('counts a refused account with two-factor sign-in like a wrong password', async () => {
    const setup = await root.withActor(CLI, (trx) =>
      sql`
        update users set totp_secret_ciphertext = '\\x01', totp_nonce = '\\x01',
          totp_wrapped_dek = '\\x01', totp_kek_version = 1 where id = ${ownerId}
      `.execute(trx),
    );
    expect(Number(setup.numAffectedRows)).toBe(1);
    try {
      expect(await statuses(6, { password: PASSWORD })).toEqual([401, 401, 401, 401, 401, 429]);
    } finally {
      await root.withActor(CLI, (trx) =>
        sql`
          update users set totp_secret_ciphertext = null, totp_nonce = null,
            totp_wrapped_dek = null, totp_kek_version = null where id = ${ownerId}
        `.execute(trx),
      );
    }
  });
});

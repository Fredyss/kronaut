import { randomBytes } from 'node:crypto';
import { encodePublicId } from '@kronaut/core';
import { createKeyring } from '@kronaut/credentials';
import { createDatabase, type Database, type TenantDb } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { pino } from 'pino';
import { Temporal } from 'temporal-polyfill';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  BASE,
  createTestInstance,
  createTestUser,
  errorOf,
  PASSWORD,
  type TestInstance,
} from '../../../base/http/testing.ts';
import { installJobQueue } from '../../../infrastructure/jobs/job-queue.ts';
import { JOBS } from '../../../infrastructure/jobs/jobs.ts';
import { hashPassword } from '../password.ts';
import type { CodeKind } from './account.ts';
import {
  addTestFactor,
  addTestRecoveryCode,
  codeCounts,
  setWrongCodes,
  type TestFactor,
} from './testing.ts';

const CLI = { kind: 'cli' } as const;
const RECOVERY = 'K7QW3MZX9D2HT5VB';
const SECOND_RECOVERY = 'A1B2C3D4E5F6G7H8';
const WRONG_RECOVERY = '0000000000000000';
const CLEAN = { totp_failures: 0, recovery_failures: 0, totp_off: false, recovery_off: false };
const keyring = createKeyring(new Map([[1, randomBytes(32)]]));
const lines: string[] = [];
const typed = new Set<string>();

let test: TestDatabase;
let root: Database;
let db: Database;
let instance: TestInstance;
let now = Temporal.Now.instant();
let people = 0;

interface Person {
  readonly id: string;
  readonly email: string;
  readonly factor: TestFactor;
}

interface Challenge {
  readonly status: string;
  readonly challenge: string;
  readonly methods: CodeKind[];
}

function asOwner<T>(work: (trx: TenantDb) => Promise<T>): Promise<T> {
  return root.withActor(CLI, work);
}

async function person(): Promise<Person> {
  const label = `coded-${++people}`;
  const id = await createTestUser(db, label);
  const factor = await addTestFactor(root, keyring, id);
  const key = instance.deps.keys.recoveryCode;
  await addTestRecoveryCode(root, key, id, RECOVERY);
  await addTestRecoveryCode(root, key, id, SECOND_RECOVERY);
  return { id, email: `${label}@example.test`, factor };
}

async function post(path: string, body: Readonly<Record<string, string>>): Promise<Response> {
  for (const field of ['password', 'code', 'challenge']) if (body[field]) typed.add(body[field]);
  return await instance.app.request(`${BASE}/v1/auth/${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
}

function login({ email }: Person, password = PASSWORD): Promise<Response> {
  return post('login', { email, password });
}

async function challengeOf(who: Person): Promise<Challenge> {
  const response = await login(who);
  expect(response.status).toBe(200);
  expect(response.headers.getSetCookie()).toEqual([]);
  return (await response.json()) as Challenge;
}

async function sendCode(who: Person, method: CodeKind, code: string): Promise<Response> {
  const { challenge } = await challengeOf(who);
  return await post('login/code', { challenge, method, code });
}

function wrongTotp({ factor }: Person): string {
  const near = new Set([-1, 0, 1].map((steps) => factor.codeAt(now, steps)));
  return ['000000', '111111', '222222', '333333'].find((code) => !near.has(code)) ?? '';
}

function sendWrong(who: Person, method: CodeKind): Promise<Response> {
  return sendCode(who, method, method === 'totp' ? wrongTotp(who) : WRONG_RECOVERY);
}

function sessionsOf(userId: string) {
  return asOwner((trx) =>
    trx
      .selectFrom('sessions')
      .select(['opened_with', 'reauthenticated_at', 'enrol_until'])
      .where('user_id', '=', userId)
      .execute(),
  );
}

function eventsOf(userId: string) {
  return asOwner((trx) =>
    trx
      .selectFrom('security_events')
      .select(['kind', 'detail'])
      .where('user_id', '=', userId)
      .where('kind', 'like', 'auth.%')
      .orderBy('id')
      .execute(),
  );
}

async function noticesFor(userId: string): Promise<string[]> {
  const { rows } = await asOwner((trx) =>
    sql<{ notice: string }>`
      select j.payload->>'notice' as notice from graphile_worker._private_jobs j
        join graphile_worker._private_tasks t on t.id = j.task_id
       where t.identifier = ${JOBS.securityNotice} and j.payload->>'userId' = ${userId}
       order by j.id
    `.execute(trx),
  );
  return rows.map((row) => row.notice);
}

async function endWaits(): Promise<void> {
  await asOwner((trx) => sql`update rate_buckets set blocked_until = null`.execute(trx));
}

async function expectIncorrect(response: Response): Promise<void> {
  expect(response.status).toBe(422);
  expect(response.headers.getSetCookie()).toEqual([]);
  expect((await errorOf(response)).details).toEqual([{ path: 'body.code', code: 'incorrect' }]);
}

async function expectSwitchedOff(response: Response): Promise<void> {
  expect(response.status).toBe(422);
  expect((await errorOf(response)).details).toEqual([{ path: 'body.code', code: 'switched_off' }]);
}

async function expectStale(response: Response): Promise<void> {
  expect(response.status).toBe(401);
  expect(response.headers.getSetCookie()).toEqual([]);
  expect((await errorOf(response)).message).toMatch(/^The sign-in has expired/);
}

beforeAll(async () => {
  test = await startTestDatabase();
  root = createDatabase({ connectionString: test.ownerUrl });
  db = createDatabase({ connectionString: test.appUrl });
  await installJobQueue(test.ownerUrl, root);
  const logger = pino({ level: 'debug' }, { write: (line: string) => lines.push(line) });
  instance = createTestInstance({ db, keyring, logger, clock: () => now });
});

beforeEach(() => {
  now = Temporal.Now.instant();
});

afterEach(() => {
  const logged = lines
    .splice(0)
    .join('\n')
    .replace(/\\[nrt]|%[0-9a-f]{2}/gi, ' ');
  const forms = [...typed].flatMap((secret) => [secret, secret.replaceAll('-', '').toUpperCase()]);
  const found = forms.filter((secret) =>
    new RegExp(`(?<![\\w.-])${secret.replace(/\W/g, '\\$&')}(?![\\w-])`).test(logged),
  );
  expect(found).toEqual([]);
});

afterAll(async () => {
  await Promise.all([db?.destroy(), root?.destroy()]);
  await test?.stop();
});

describe('signing in with a second factor (AUTH-06)', () => {
  it('opens no session with the right password alone', async () => {
    const who = await person();
    expect(await challengeOf(who)).toEqual({
      status: 'code_required',
      challenge: expect.stringMatching(/^kro_chl_/),
      methods: ['totp', 'recovery_code'],
      appOff: false,
    });
    expect(await sessionsOf(who.id)).toEqual([]);
    expect(await eventsOf(who.id)).toEqual([]);
  });

  it('answers a wrong password as for any account', async () => {
    const who = await person();
    const response = await login(who, 'not the right password');
    expect(response.status).toBe(401);
    expect((await errorOf(response)).message).toBe('The email or password is incorrect.');
  });

  it('opens a full session with the password and an authenticator code', async () => {
    const who = await person();
    await setWrongCodes(root, who.id, 'totp', 3);
    await setWrongCodes(root, who.id, 'recovery_code', 3);
    const response = await sendCode(who, 'totp', who.factor.codeAt(now));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      status: 'signed_in',
      userId: encodePublicId('user', who.id),
    });
    expect(await sessionsOf(who.id)).toEqual([
      {
        opened_with: 'totp',
        reauthenticated_at: new Date(now.epochMilliseconds),
        enrol_until: null,
      },
    ]);
    expect(await codeCounts(root, who.id)).toEqual(CLEAN);
    expect(await eventsOf(who.id)).toEqual([
      { kind: 'auth.login_succeeded', detail: { method: 'totp' } },
    ]);

    const cookie = response.headers.getSetCookie()[0]?.split(';')[0] ?? '';
    const me = await instance.app.request(`${BASE}/v1/me`, { headers: { cookie } });
    expect(await me.json()).toMatchObject({ secondFactor: { totp: 'on' } });
  });

  it('opens a session with a recovery code that does not count as confirmed', async () => {
    const who = await person();
    await setWrongCodes(root, who.id, 'totp', 3);
    await setWrongCodes(root, who.id, 'recovery_code', 3);
    const response = await sendCode(who, 'recovery_code', 'k7qw-3mzx-9d2h-t5vb');
    expect(response.status).toBe(200);
    expect(response.headers.getSetCookie()).toHaveLength(1);
    expect(await sessionsOf(who.id)).toEqual([
      {
        opened_with: 'recovery_code',
        reauthenticated_at: new Date(0),
        enrol_until: new Date(now.add({ minutes: 15 }).epochMilliseconds),
      },
    ]);
    expect(await codeCounts(root, who.id)).toEqual(CLEAN);
  });
});

describe('wrong codes at sign-in (AUTH-06)', () => {
  it('counts a wrong code of each kind on its own', async () => {
    const who = await person();
    await expectIncorrect(await sendWrong(who, 'totp'));
    expect(await codeCounts(root, who.id)).toEqual({ ...CLEAN, totp_failures: 1 });
    await expectIncorrect(await sendWrong(who, 'recovery_code'));
    expect(await codeCounts(root, who.id)).toEqual({
      ...CLEAN,
      totp_failures: 1,
      recovery_failures: 1,
    });
    expect(await eventsOf(who.id)).toEqual([
      { kind: 'auth.code_failed', detail: { method: 'totp' } },
      { kind: 'auth.code_failed', detail: { method: 'recovery_code' } },
    ]);
    expect(await sessionsOf(who.id)).toEqual([]);
  });

  it('takes a recovery code once', async () => {
    const who = await person();
    expect((await sendCode(who, 'recovery_code', RECOVERY)).status).toBe(200);
    await expectIncorrect(await sendCode(who, 'recovery_code', RECOVERY));
    expect(await codeCounts(root, who.id)).toEqual({ ...CLEAN, recovery_failures: 1 });
    expect((await sendCode(who, 'recovery_code', SECOND_RECOVERY)).status).toBe(200);
    expect((await challengeOf(who)).methods).toEqual(['totp']);
  });

  it('takes an authenticator code once, and none from an earlier step after it', async () => {
    const who = await person();
    const code = who.factor.codeAt(now);
    expect((await sendCode(who, 'totp', code)).status).toBe(200);
    await expectIncorrect(await sendCode(who, 'totp', code));
    await expectIncorrect(await sendCode(who, 'totp', who.factor.codeAt(now, -1)));
    expect(await codeCounts(root, who.id)).toEqual({ ...CLEAN, totp_failures: 2 });
    expect((await sendCode(who, 'totp', who.factor.codeAt(now, 1))).status).toBe(200);
  });

  it('lets one of two equal codes sent at once through', async () => {
    const who = await person();
    const { challenge } = await challengeOf(who);
    const body = { challenge, method: 'totp', code: who.factor.codeAt(now) };
    const both = await Promise.all([post('login/code', body), post('login/code', body)]);
    expect(both.map((response) => response.status).sort()).toEqual([200, 422]);
    expect(await sessionsOf(who.id)).toHaveLength(1);
  });

  it.each([
    [4, 0],
    [5, 2],
    [9, 32],
    [10, 60],
    [99, 60],
  ])('after wrong code %i the next one waits %i s', async (n, seconds) => {
    const who = await person();
    await setWrongCodes(root, who.id, 'totp', n - 1);
    await expectIncorrect(await sendWrong(who, 'totp'));
    const next = await sendWrong(who, 'totp');
    if (seconds === 0) {
      await expectIncorrect(next);
      return;
    }
    expect(next.status).toBe(429);
    expect((await errorOf(next)).code).toBe('rate_limited');
    const wait = Number(next.headers.get('retry-after'));
    expect(wait).toBeGreaterThan(seconds / 2);
    expect(wait).toBeLessThanOrEqual(seconds);
    expect((await codeCounts(root, who.id)).totp_failures).toBe(n);
  });

  it('refuses even the right code while its kind waits, and lets the other kind in', async () => {
    const who = await person();
    await setWrongCodes(root, who.id, 'totp', 9);
    await expectIncorrect(await sendWrong(who, 'totp'));
    expect((await sendCode(who, 'totp', who.factor.codeAt(now))).status).toBe(429);
    expect(await sessionsOf(who.id)).toEqual([]);
    expect((await sendCode(who, 'recovery_code', RECOVERY)).status).toBe(200);
    expect((await sendCode(who, 'totp', who.factor.codeAt(now))).status).toBe(200);
  });

  it('mails the owner at the fifth wrong code and not again at the sixth', async () => {
    const who = await person();
    await setWrongCodes(root, who.id, 'totp', 3);
    await expectIncorrect(await sendWrong(who, 'totp'));
    expect(await noticesFor(who.id)).toEqual([]);
    await expectIncorrect(await sendWrong(who, 'totp'));
    expect(await noticesFor(who.id)).toEqual(['wrong_codes']);
    await asOwner((trx) =>
      sql`delete from graphile_worker._private_jobs where payload->>'userId' = ${who.id}`.execute(
        trx,
      ),
    );
    await endWaits();
    await expectIncorrect(await sendWrong(who, 'totp'));
    expect(await noticesFor(who.id)).toEqual([]);
  });

  it.each([
    ['totp', 'recovery_code'],
    ['recovery_code', 'totp'],
  ] as const)('switches %s off at the hundredth, until a sign-in with %s', async (kind, other) => {
    const who = await person();
    const right = { totp: () => who.factor.codeAt(now), recovery_code: () => RECOVERY };
    await setWrongCodes(root, who.id, kind, 99);
    await expectIncorrect(await sendWrong(who, kind));
    expect(await noticesFor(who.id)).toEqual(['codes_switched_off']);
    await endWaits();
    await expectSwitchedOff(await sendCode(who, kind, right[kind]()));
    const counts = await codeCounts(root, who.id);
    expect(kind === 'totp' ? counts.totp_failures : counts.recovery_failures).toBe(100);
    expect((await challengeOf(who)).methods).toEqual([other]);

    expect((await sendCode(who, other, right[other]())).status).toBe(200);
    expect(await codeCounts(root, who.id)).toEqual(CLEAN);
    expect((await sendCode(who, kind, right[kind]())).status).toBe(200);
  });

  it('offers no kind when both are switched off, and still asks for a code', async () => {
    const who = await person();
    await setWrongCodes(root, who.id, 'totp', 99);
    await setWrongCodes(root, who.id, 'recovery_code', 99);
    await expectIncorrect(await sendWrong(who, 'totp'));
    await expectIncorrect(await sendWrong(who, 'recovery_code'));
    expect(await challengeOf(who)).toMatchObject({
      ...{ status: 'code_required', methods: [], appOff: true },
    });
  });
});

describe('a sign-in challenge (AUTH-06)', () => {
  it('ends after 5 minutes', async () => {
    const who = await person();
    const { challenge } = await challengeOf(who);
    now = now.add({ minutes: 5 });
    const code = who.factor.codeAt(now);
    await expectStale(await post('login/code', { challenge, method: 'totp', code }));
    expect(await codeCounts(root, who.id)).toEqual(CLEAN);
  });

  it('works only as it was signed', async () => {
    const who = await person();
    const { challenge } = await challengeOf(who);
    const last = challenge.endsWith('A') ? 'Q' : 'A';
    const code = who.factor.codeAt(now);
    for (const forged of [`${challenge.slice(0, -1)}${last}`, 'kro_chl_', 'kro_rst_abc']) {
      await expectStale(await post('login/code', { challenge: forged, method: 'totp', code }));
    }
    expect(await codeCounts(root, who.id)).toEqual(CLEAN);
  });

  it('dies with a password change', async () => {
    const who = await person();
    const { challenge } = await challengeOf(who);
    const hash = await hashPassword('a brand new passphrase');
    await asOwner((trx) =>
      trx.updateTable('users').set({ password_hash: hash }).where('id', '=', who.id).execute(),
    );
    const code = who.factor.codeAt(now);
    await expectStale(await post('login/code', { challenge, method: 'totp', code }));
  });

  it.each(['user.second_factor_added', 'user.second_factor_replaced'])(
    'dies with %s',
    async (event) => {
      const who = await person();
      const { challenge } = await challengeOf(who);
      const factor = await addTestFactor(root, keyring, who.id, event);
      const code = factor.codeAt(now);
      await expectStale(await post('login/code', { challenge, method: 'totp', code }));
    },
  );

  it.each(['user.second_factor_removed', 'cli.second_factor_cleared'])(
    'stays dead after %s and a new factor',
    async (event) => {
      const who = await person();
      const { challenge } = await challengeOf(who);
      await asOwner(async (trx) => {
        await trx
          .updateTable('users')
          .set({
            totp_secret_ciphertext: null,
            totp_nonce: null,
            totp_wrapped_dek: null,
            totp_kek_version: null,
          })
          .where('id', '=', who.id)
          .execute();
        await trx.insertInto('security_events').values({ user_id: who.id, kind: event }).execute();
      });
      const body = { challenge, method: 'recovery_code', code: RECOVERY };
      await expectStale(await post('login/code', body));
      await addTestFactor(root, keyring, who.id, 'user.second_factor_added');
      await expectStale(await post('login/code', body));
    },
  );
});

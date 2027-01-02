import { randomBytes } from 'node:crypto';
import { createKeyring } from '@kronaut/credentials';
import { createDatabase, type Database, type TenantDb } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { pino } from 'pino';
import { Temporal } from 'temporal-polyfill';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  BASE,
  createTestInstance,
  createTestUser,
  errorOf,
  PASSWORD,
  type TestInstance,
} from '../../../base/http/testing.ts';
import { installJobQueue } from '../../../infrastructure/jobs/job-queue.ts';
import { whileHeld } from '../../../testing/lock-wait.ts';
import { issueResetToken } from '../one-time-tokens/reset-token.ts';
import { hashPassword } from '../password.ts';
import { NEVER_RESTORED } from '../testing.ts';
import { addTestFactor, useTestSeed } from './testing.ts';

const CLI = { kind: 'cli' } as const;
const NOW = Temporal.Now.instant();
let now = NOW;
const keyring = createKeyring(new Map([[1, randomBytes(32)]]));
const lines: string[] = [];

let test: TestDatabase;
let root: Database;
let db: Database;
let brokerDb: Database;
let instance: TestInstance;

async function post(path: string, body: unknown): Promise<Response> {
  return await instance.app.request(`${BASE}/v1/auth/${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
}

function login(label: string): Promise<Response> {
  return post('login', { email: `${label}@example.test`, password: PASSWORD });
}

async function challengeOf(label: string): Promise<string> {
  return ((await (await login(label)).json()) as { challenge: string }).challenge;
}

function setPassword(userId: string, hash: string) {
  return (trx: TenantDb) =>
    trx.updateTable('users').set({ password_hash: hash }).where('id', '=', userId).execute();
}

function addFactor(userId: string) {
  return async (trx: TenantDb) => {
    await useTestSeed(trx, keyring, userId, randomBytes(20));
    await trx
      .insertInto('security_events')
      .values({ user_id: userId, kind: 'user.second_factor_added' })
      .execute();
  };
}

async function expectNoSession(userId: string, response: Response): Promise<void> {
  expect(response.headers.getSetCookie()).toEqual([]);
  const sessions = await root.withActor(CLI, (trx) =>
    trx.selectFrom('sessions').select('id').where('user_id', '=', userId).execute(),
  );
  expect(sessions).toEqual([]);
}

beforeAll(async () => {
  test = await startTestDatabase();
  root = createDatabase({ connectionString: test.ownerUrl });
  await installJobQueue(test.ownerUrl, root);
  db = createDatabase({ connectionString: test.appUrl });
  brokerDb = createDatabase({ connectionString: test.brokerUrl });
  const logger = pino({ level: 'debug' }, { write: (line: string) => lines.push(line) });
  instance = createTestInstance({ db, brokerDb, keyring, logger, clock: () => now });
});

beforeEach(() => {
  now = NOW;
});

afterAll(async () => {
  await Promise.all([db?.destroy(), brokerDb?.destroy(), root?.destroy()]);
  await test?.stop();
});

describe('a sign-in beside a change (AUTH-06)', () => {
  it('asks for a code when a factor is set up while the password is checked', async () => {
    const id = await createTestUser(db, 'setup-beside');
    const response = await whileHeld(root, addFactor(id), () => login('setup-beside'));
    expect(response.status).toBe(200);
    expect(await response.clone().json()).toMatchObject({ status: 'code_required' });
    await expectNoSession(id, response);
  });

  it('answers as for a wrong password when the password changes meanwhile', async () => {
    const id = await createTestUser(db, 'change-beside');
    const hash = await hashPassword('a brand new passphrase');
    const response = await whileHeld(root, setPassword(id, hash), () => login('change-beside'));
    expect(response.status).toBe(401);
    expect((await errorOf(response)).message).toBe('The email or password is incorrect.');
    await expectNoSession(id, response);
  });

  it.each(['password', 'factor'])('refuses a code when the %s changes meanwhile', async (what) => {
    const label = `code-beside-${what}`;
    const id = await createTestUser(db, label);
    const factor = await addTestFactor(root, keyring, id);
    const challenge = await challengeOf(label);
    const hash = await hashPassword('a brand new passphrase');
    const response = await whileHeld(
      root,
      what === 'password' ? setPassword(id, hash) : addFactor(id),
      () => post('login/code', { challenge, method: 'totp', code: factor.codeAt(NOW) }),
    );
    expect(response.status).toBe(401);
    await expectNoSession(id, response);
  });
});

describe('the time a code is judged at (AUTH-06)', () => {
  it.each([
    { name: 'the code', wait: 4, codeAge: 4, status: 422 },
    { name: 'the challenge', wait: 6, codeAge: 0, status: 401 },
  ])('is when the account is free: $name has expired by then', async (step) => {
    const { name, wait, codeAge, status } = step;
    const login = `slow-lock-${name.replace('the ', '')}`;
    const id = await createTestUser(db, login);
    const factor = await addTestFactor(root, keyring, id);
    const challenge = await challengeOf(login);
    const code = factor.codeAt(NOW.add({ minutes: wait - codeAge }));
    const response = await whileHeld(
      root,
      (trx) => trx.selectFrom('users').select('id').where('id', '=', id).forUpdate().execute(),
      () => post('login/code', { challenge, method: 'totp', code }),
      () => {
        now = NOW.add({ minutes: wait });
      },
    );
    expect(response.status).toBe(status);
    await expectNoSession(id, response);
  });

  it.each([
    { left: 'ended', wait: 15, status: 400 },
    { left: 'a minute left', wait: 14, status: 200 },
  ])('is when the account is free for a password link too: $left', async ({ wait, status }) => {
    const label = `slow-link-${wait}`;
    const id = await createTestUser(db, label);
    const { password_hash: passwordHash } = await root.withActor(CLI, (trx) =>
      trx
        .selectFrom('users')
        .select('password_hash')
        .where('id', '=', id)
        .executeTakeFirstOrThrow(),
    );
    const state = { passwordHash, restored: NEVER_RESTORED, now: NOW };
    const token = issueResetToken(instance.deps.keys.reset, { userId: id, ...state });
    const response = await whileHeld(
      root,
      (trx) => trx.selectFrom('users').select('id').where('id', '=', id).forUpdate().execute(),
      () => post('password', { token, password: 'a brand new passphrase' }),
      () => {
        now = NOW.add({ minutes: wait });
      },
    );
    expect(response.status).toBe(status);
    now = NOW;
    expect((await login(label)).status).toBe(status === 200 ? 401 : 200);
  });

  it('is when the account is free for a password alone too', async () => {
    const id = await createTestUser(db, 'slow-password');
    const later = NOW.add({ minutes: 4 });
    const response = await whileHeld(
      root,
      (trx) => trx.selectFrom('users').select('id').where('id', '=', id).forUpdate().execute(),
      () => login('slow-password'),
      () => {
        now = later;
      },
    );
    expect(response.status).toBe(200);
    const sessions = await root.withActor(CLI, (trx) =>
      trx.selectFrom('sessions').select('reauthenticated_at').where('user_id', '=', id).execute(),
    );
    expect(sessions).toEqual([{ reauthenticated_at: new Date(later.epochMilliseconds) }]);
  });
});

describe('SEC-01 what a sign-in with a code leaves behind', () => {
  it('writes no code, challenge or secret to the log or the database', async () => {
    const id = await createTestUser(db, 'canary');
    const factor = await addTestFactor(root, keyring, id);
    const recovery = 'CANARY7QW3MZX9D2';
    const challenge = await challengeOf('canary');
    const code = factor.codeAt(NOW);
    const codes = [code];
    const secrets = [
      challenge,
      recovery,
      factor.seed.toString('base64'),
      factor.seed.toString('hex'),
    ];
    await post('login/code', { challenge, method: 'recovery_code', code: recovery });
    expect((await post('login/code', { challenge, method: 'totp', code })).status).toBe(200);
    await post('login/code', { challenge, method: 'totp', code });
    const foreign = createKeyring(new Map([[1, randomBytes(32)]]));
    const broken = await addTestFactor(root, foreign, id);
    const unreadable = { challenge: await challengeOf('canary'), code: broken.codeAt(NOW) };
    expect((await post('login/code', { ...unreadable, method: 'totp' })).status).toBe(503);
    secrets.push(unreadable.challenge);
    codes.push(unreadable.code);

    const stored = await root.withActor(CLI, (trx) =>
      Promise.all([
        trx.selectFrom('security_events').selectAll().where('user_id', '=', id).execute(),
        trx.selectFrom('rate_buckets').selectAll().execute(),
      ]),
    );
    const seen = `${lines.join('')}${JSON.stringify(stored)}`;
    expect(lines.length).toBeGreaterThan(0);
    for (const secret of secrets) expect(seen).not.toContain(secret);
    for (const typed of codes)
      expect(seen).not.toMatch(new RegExp(`(?<![\\w.-])${typed}(?![\\w-])`));
  });
});

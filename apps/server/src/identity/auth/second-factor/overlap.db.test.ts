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
import { sealTotpSeed } from '../../../infrastructure/credentials/totp-seed.ts';
import { whileHeld } from '../../../testing/lock-wait.ts';
import { hashPassword } from '../password.ts';
import { addTestFactor } from './testing.ts';

const CLI = { kind: 'cli' } as const;
const NOW = Temporal.Now.instant();
let now = NOW;
const keyring = createKeyring(new Map([[1, randomBytes(32)]]));
const lines: string[] = [];

let test: TestDatabase;
let root: Database;
let db: Database;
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
    const sealed = sealTotpSeed(keyring, userId, randomBytes(20));
    await trx
      .updateTable('users')
      .set({
        totp_secret_ciphertext: sealed.ciphertext,
        totp_nonce: sealed.nonce,
        totp_wrapped_dek: sealed.wrappedDek,
        totp_kek_version: sealed.kekVersion,
      })
      .where('id', '=', userId)
      .execute();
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
  db = createDatabase({ connectionString: test.appUrl });
  const logger = pino({ level: 'debug' }, { write: (line: string) => lines.push(line) });
  instance = createTestInstance({ db, keyring, logger, clock: () => now });
});

beforeEach(() => {
  now = NOW;
});

afterAll(async () => {
  await Promise.all([db?.destroy(), root?.destroy()]);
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
  it('is when the whole request has arrived', async () => {
    const id = await createTestUser(db, 'slow-body');
    const factor = await addTestFactor(root, keyring, id);
    const challenge = await challengeOf('slow-body');
    const body = JSON.stringify({ challenge, method: 'totp', code: factor.codeAt(NOW) });
    const { readable, writable } = new TransformStream<Uint8Array, Uint8Array>();
    const pending = instance.app.request(`${BASE}/v1/auth/login/code`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: readable,
      duplex: 'half',
    } as RequestInit);
    await new Promise((resolve) => setTimeout(resolve, 50));
    now = NOW.add({ minutes: 4 });
    const writer = writable.getWriter();
    await writer.write(new TextEncoder().encode(body));
    await writer.close();
    const response = await pending;
    expect(response.status).toBe(422);
    await expectNoSession(id, response);
  });

  it('is when the account is free, not when the request began to wait', async () => {
    const id = await createTestUser(db, 'slow-lock');
    const factor = await addTestFactor(root, keyring, id);
    const challenge = await challengeOf('slow-lock');
    const body = { challenge, method: 'totp', code: factor.codeAt(NOW) };
    const response = await whileHeld(
      root,
      (trx) => trx.selectFrom('users').select('id').where('id', '=', id).forUpdate().execute(),
      () => {
        const sent = post('login/code', body);
        setTimeout(() => {
          now = NOW.add({ minutes: 4 });
        }, 10);
        return sent;
      },
    );
    expect(response.status).toBe(422);
    await expectNoSession(id, response);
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
    expect((await post('login/code', { ...unreadable, method: 'totp' })).status).toBe(500);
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

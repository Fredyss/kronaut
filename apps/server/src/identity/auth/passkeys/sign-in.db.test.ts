import { randomBytes } from 'node:crypto';
import { encodePublicId } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { BASE, createTestUser, errorOf, PASSWORD } from '../../../base/http/testing.ts';
import { installJobQueue } from '../../../infrastructure/jobs/job-queue.ts';
import type { PasskeyAnswer } from '../../../infrastructure/passkeys/answer.ts';
import {
  answerWith,
  makeTestPasskey,
  type TestAlgorithm,
  type Tweaks,
} from '../../../infrastructure/passkeys/testing.ts';
import { whileHeld } from '../../../testing/lock-wait.ts';
import { markRestored } from '../../../testing/restore.ts';
import { hashPassword } from '../password.ts';
import { cookieOf, me, type SetupRig, setupRig } from '../second-factor/testing/setup-rig.ts';
import { codeCounts, setWrongCodes } from '../second-factor/testing.ts';
import { addTestPasskey, type Owned, ownAnswer, passkeysOf, SITE } from './testing.ts';

const REFUSED = "That passkey didn't work. Use another way to sign in.";
const CLEAN = { totp_failures: 0, recovery_failures: 0, totp_off: false, recovery_off: false };

let test: TestDatabase;
let rig: SetupRig;
let people = 0;

beforeAll(async () => {
  test = await startTestDatabase();
  rig = setupRig(test);
  await installJobQueue(test.ownerUrl, rig.root);
});

afterAll(async () => {
  await rig?.stop();
  await test?.stop();
});

function person(): Promise<string> {
  return createTestUser(rig.db, `keyed-${++people}`);
}

function send(path: string, body?: unknown, origin: string | null = BASE): Promise<Response> {
  return Promise.resolve(
    rig.instance.app.request(`${BASE}/v1/auth/login/passkey${path}`, {
      method: 'POST',
      headers: {
        ...(body === undefined ? {} : { 'content-type': 'application/json' }),
        ...(origin === null ? {} : { origin }),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    }),
  );
}

async function challenge(): Promise<string> {
  const response = await send('/options');
  expect(response.status).toBe(200);
  return ((await response.json()) as { options: { challenge: string } }).options.challenge;
}

function signInWith(answer: PasskeyAnswer): Promise<Response> {
  return send('', { passkey: answer });
}

async function signIn(passkey: Owned, tweaks: Tweaks = {}): Promise<Response> {
  return await signInWith(ownAnswer(passkey, await challenge(), tweaks));
}

function sessionsOf(userId: string) {
  return rig.rows(sql<{ opened_with: string; reauthenticated_at: Date; enrol_until: Date | null }>`
    select opened_with, reauthenticated_at, enrol_until from sessions where user_id = ${userId}`);
}

async function signInEvents(userId: string) {
  return await rig.rows(sql<{ kind: string; detail: Record<string, unknown> }>`
    select kind, detail from security_events
     where user_id = ${userId} and kind like 'auth.%' order by id`);
}

async function expectRefused(response: Response, userId?: string): Promise<void> {
  expect(response.status).toBe(401);
  expect(response.headers.getSetCookie()).toEqual([]);
  expect(await errorOf(response)).toMatchObject({ code: 'unauthenticated', message: REFUSED });
  if (userId !== undefined) expect(await sessionsOf(userId)).toEqual([]);
}

describe('signing in with a passkey (AUTH-07)', () => {
  it('asks without naming anyone, and only for this host', async () => {
    const response = await send('/options');
    expect(await response.json()).toEqual({
      options: {
        challenge: expect.stringMatching(/^[\w-]{75}$/),
        rpId: 'kronaut.example.test',
        timeout: 300_000,
        userVerification: 'required',
      },
    });
  });

  it.each<TestAlgorithm>(['ML-DSA-87', 'ML-DSA-65', 'ML-DSA-44', 'ES384', 'RS256', 'ES256'])(
    'opens a full session with %s alone',
    async (algorithm) => {
      const id = await person();
      const passkey = await addTestPasskey(rig.root, id, { algorithm, synced: false });
      const response = await signIn(passkey, { counter: 4 });
      const at = await sessionsOf(id);
      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({
        status: 'signed_in',
        userId: encodePublicId('user', id),
      });
      expect(at).toEqual([
        { opened_with: 'passkey', reauthenticated_at: expect.any(Date), enrol_until: null },
      ]);
      expect(rig.now().epochMilliseconds - (at[0]?.reauthenticated_at.getTime() ?? 0)).toBeLessThan(
        10_000,
      );
      expect(await me(rig, cookieOf(response))).toMatchObject({ totp: 'none', setupUntil: null });
      expect(await passkeysOf(rig.root, id)).toEqual([
        { id: passkey.id, sign_count: '4', backed_up: false, last_used_at: expect.any(Date) },
      ]);
      expect(await signInEvents(id)).toEqual([
        {
          kind: 'auth.login_succeeded',
          detail: { method: 'passkey', challenge: expect.stringMatching(/^[0-9a-f]{32}$/) },
        },
      ]);
    },
  );

  it('works while the password and both codes wait, and switches the codes back on', async () => {
    const id = await person();
    const passkey = await addTestPasskey(rig.root, id);
    await setWrongCodes(rig.root, id, 'totp', 100);
    await setWrongCodes(rig.root, id, 'recovery_code', 100);
    await rig.rows(sql`
      update users set totp_off_at = now(), recovery_off_at = now() where id = ${id}`);
    const email = `keyed-${people}@example.test`;
    expect((await login(email, 'not the right password')).status).toBe(401);
    await rig.rows(sql`update rate_buckets set blocked_until = now() + interval '1 minute'`);
    expect((await login(email, PASSWORD)).status).toBe(429);
    expect((await signIn(passkey)).status).toBe(200);
    expect(await codeCounts(rig.root, id)).toEqual(CLEAN);
  });

  it('takes an answer once', async () => {
    const id = await person();
    const answer = ownAnswer(await addTestPasskey(rig.root, id), await challenge());
    expect((await signInWith(answer)).status).toBe(200);
    await expectRefused(await signInWith(answer));
    expect(await sessionsOf(id)).toHaveLength(1);
  });

  it('lets one of two equal answers sent at once through', async () => {
    const id = await person();
    const answer = ownAnswer(await addTestPasskey(rig.root, id), await challenge());
    const both = await Promise.all([signInWith(answer), signInWith(answer)]);
    expect(both.map(({ status }) => status).sort()).toEqual([200, 401]);
    expect(await sessionsOf(id)).toHaveLength(1);
  });

  it('takes no answer that another site sends, or that names no site', async () => {
    const id = await person();
    const passkey = await addTestPasskey(rig.root, id);
    for (const origin of ['https://evil.example.test', null]) {
      const body = { passkey: ownAnswer(passkey, await challenge()) };
      const response = await send('', body, origin);
      expect(response.status).toBe(403);
      expect(response.headers.getSetCookie()).toEqual([]);
    }
    expect(await sessionsOf(id)).toEqual([]);
  });
});

function holdAccount(id: string) {
  return (trx: TenantDb) =>
    trx.selectFrom('users').select('id').where('id', '=', id).forUpdate().execute();
}

function erase(id: string) {
  return (trx: TenantDb) =>
    trx
      .updateTable('users')
      .set({ email: null, email_normalized: null, erased_at: sql<Date>`now()` })
      .where('id', '=', id)
      .execute();
}

function login(email: string, password: string): Promise<Response> {
  return Promise.resolve(
    rig.instance.app.request(`${BASE}/v1/auth/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email, password }),
    }),
  );
}

describe('an answer that is refused (AUTH-07)', () => {
  it('has a challenge that this server did not make, or that has expired', async () => {
    const id = await person();
    const passkey = await addTestPasskey(rig.root, id);
    const forged = randomBytes(56).toString('base64url');
    await expectRefused(await signInWith(ownAnswer(passkey, forged)), id);
    const old = await challenge();
    rig.tick({ minutes: 5 });
    await expectRefused(await signInWith(ownAnswer(passkey, old)), id);
  });

  it('comes from a passkey that nobody has, or one made for another host', async () => {
    const id = await person();
    const unknown = { ...makeTestPasskey(), id: '', userId: id };
    await expectRefused(await signIn(unknown), id);
    const stale = await addTestPasskey(rig.root, id, { rpId: 'old.example.test' });
    await expectRefused(await signIn(stale), id);
  });

  it('names no account, or another one', async () => {
    const id = await person();
    const passkey = await addTestPasskey(rig.root, id);
    const other = Buffer.from((await person()).replaceAll('-', ''), 'hex');
    for (const userHandle of [null, other, Buffer.alloc(0)]) {
      const asked = { site: SITE, challenge: await challenge(), userHandle };
      await expectRefused(await signInWith(answerWith(passkey, asked)), id);
    }
  });

  it.each<[string, Tweaks]>([
    ['another origin', { clientData: { origin: 'https://evil.example.test' } }],
    ['another host', { rpId: 'evil.example.test' }],
    ['another type', { clientData: { type: 'webauthn.create' } }],
    ['a frame of another site', { clientData: { crossOrigin: true } }],
    ['no fingerprint, face or PIN', { verified: false }],
    ['another answer to whether it can sync', { synced: false, counter: 9 }],
  ])('carries %s', async (_what, tweaks) => {
    const id = await person();
    const passkey = await addTestPasskey(rig.root, id);
    await expectRefused(await signIn(passkey, tweaks), id);
    expect(await signInEvents(id)).toEqual([]);
  });

  it('is signed by another key', async () => {
    const id = await person();
    const passkey = await addTestPasskey(rig.root, id);
    await expectRefused(await signIn({ ...passkey, sign: makeTestPasskey().sign }), id);
  });

  it('belongs to an account that was erased', async () => {
    const id = await person();
    const passkey = await addTestPasskey(rig.root, id);
    await rig.root.withActor({ kind: 'cli' }, erase(id));
    await expectRefused(await signIn(passkey), id);
  });
});

describe('the counter of a passkey (AUTH-07)', () => {
  it.each([
    { stored: 5, sent: 5 },
    { stored: 5, sent: 4 },
    { stored: 5, sent: 0 },
  ])('refuses a device at $stored that sends $sent, and locks nothing', async (counts) => {
    const id = await person();
    const { stored: counter, sent } = counts;
    const passkey = await addTestPasskey(rig.root, id, { synced: false, counter });
    await expectRefused(await signIn(passkey, { counter: sent }), id);
    expect(await signInEvents(id)).toEqual([
      { kind: 'auth.passkey_counter', detail: { passkey: passkey.id } },
    ]);
    expect((await passkeysOf(rig.root, id))[0]).toMatchObject({ sign_count: '5' });
    expect((await signIn(passkey, { counter: 6 })).status).toBe(200);
  });

  it('judges nothing on a device that never counts', async () => {
    const id = await person();
    const passkey = await addTestPasskey(rig.root, id, { synced: false });
    expect((await signIn(passkey)).status).toBe(200);
    expect((await signIn(passkey)).status).toBe(200);
  });

  it('keeps the higher value of a synced one', async () => {
    const id = await person();
    const passkey = await addTestPasskey(rig.root, id, { counter: 7 });
    expect((await signIn(passkey, { counter: 3, backedUp: false })).status).toBe(200);
    expect((await passkeysOf(rig.root, id))[0]).toMatchObject({
      ...{ sign_count: '7', backed_up: false },
    });
  });
});

describe('an answer that waits for the account (AUTH-07)', () => {
  it.each([
    {
      what: 'the passkey is removed',
      change: (id: string) => (trx: TenantDb) =>
        trx.deleteFrom('user_passkeys').where('user_id', '=', id).execute(),
    },
    { what: 'the account is erased', change: erase },
    {
      what: 'another key takes its place',
      change: (id: string) => (trx: TenantDb) =>
        trx
          .updateTable('user_passkeys')
          .set({ public_key: makeTestPasskey().publicKey })
          .where('user_id', '=', id)
          .execute(),
    },
  ])('is refused when $what meanwhile', async ({ change }) => {
    const id = await person();
    const answer = ownAnswer(await addTestPasskey(rig.root, id), await challenge());
    const response = await whileHeld(
      rig.root,
      async (trx) => {
        await holdAccount(id)(trx);
        await change(id)(trx);
      },
      () => signInWith(answer),
    );
    await expectRefused(response, id);
  });

  it('is refused when its challenge has expired by then', async () => {
    const id = await person();
    const answer = ownAnswer(await addTestPasskey(rig.root, id), await challenge());
    const response = await whileHeld(
      rig.root,
      holdAccount(id),
      () => signInWith(answer),
      () => rig.tick({ minutes: 5 }),
    );
    await expectRefused(response, id);
  });

  it('still signs in when only the password changed', async () => {
    const id = await person();
    const answer = ownAnswer(await addTestPasskey(rig.root, id), await challenge());
    const hash = await hashPassword('a brand new passphrase');
    const response = await whileHeld(
      rig.root,
      (trx) => sql`update users set password_hash = ${hash} where id = ${id}`.execute(trx),
      () => signInWith(answer),
    );
    expect(response.status).toBe(200);
  });
});

describe('SEC-01 what a sign-in with a passkey leaves behind (AUTH-07)', () => {
  it('writes no challenge and no answer to the log or the database', async () => {
    const id = await person();
    const passkey = await addTestPasskey(rig.root, id);
    const used = await challenge();
    const right = ownAnswer(passkey, used);
    const wrong = ownAnswer(passkey, await challenge(), { verified: false });
    expect((await signInWith(right)).status).toBe(200);
    await expectRefused(await signInWith(wrong));
    const stored = await rig.rows(sql`select detail from security_events where user_id = ${id}`);
    const seen = `${rig.lines.join('')}${JSON.stringify(stored)}`;
    expect(seen).toContain('passkey sign-in refused');
    const secrets = [used, Buffer.from(used, 'base64url').toString('hex')];
    for (const { response } of [right, wrong]) {
      secrets.push(response.clientDataJSON, response.signature, response.authenticatorData);
    }
    for (const secret of secrets) expect(seen).not.toContain(secret);
  });
});

describe('a restore (AUTH-07)', () => {
  it('ends every challenge from before it, also one that is already waiting', async () => {
    const id = await person();
    const passkey = await addTestPasskey(rig.root, id);
    const before = ownAnswer(passkey, await challenge());
    const waiting = ownAnswer(passkey, await challenge());
    const response = await whileHeld(
      rig.root,
      holdAccount(id),
      () => signInWith(waiting),
      () => markRestored(rig.db, test.operatorUrl),
    );
    await expectRefused(response, id);
    await expectRefused(await signInWith(before), id);
    expect((await signIn(passkey)).status).toBe(200);
  });
});

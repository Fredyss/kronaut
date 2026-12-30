import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestUser, errorOf, PASSWORD } from '../../../base/http/testing.ts';
import { installJobQueue } from '../../../infrastructure/jobs/job-queue.ts';
import { whileHeld } from '../../../testing/lock-wait.ts';
import { issueResetToken } from '../one-time-tokens/reset-token.ts';
import {
  begin,
  codeFor,
  cookieOf,
  finish,
  mailedLink,
  me,
  newPerson,
  openLink,
  post,
  type SetupRig,
  setupRig,
  signIn,
  withFactor,
} from '../second-factor/testing/setup-rig.ts';
import { addTestRecoveryCode, codeCounts, setWrongCodes } from '../second-factor/testing.ts';
import { NEVER_RESTORED } from '../testing.ts';
import { addTestPasskey } from './testing.ts';

const RECOVERY = 'K7QW3MZX9D2HT5VB';
const OTHER_HOST = 'old.example.test';
const HOSTS = [
  { state: 'working', rpId: 'kronaut.example.test' },
  { state: 'stuck', rpId: OTHER_HOST },
];

let test: TestDatabase;
let rig: SetupRig;

beforeAll(async () => {
  test = await startTestDatabase();
  rig = setupRig(test);
  await installJobQueue(test.ownerUrl, rig.root);
});

afterAll(async () => {
  await rig?.stop();
  await test?.stop();
});

function login(label: string): Promise<Response> {
  return post(rig, 'login', { email: `${label}@example.test`, password: PASSWORD });
}

async function sessionCount(userId: string): Promise<number> {
  return (await rig.rows(sql`select id from sessions where user_id = ${userId}`)).length;
}

async function keyed(label: string, rpId?: string): Promise<string> {
  const id = await createTestUser(rig.db, label);
  await addTestPasskey(rig.root, id, rpId === undefined ? {} : { rpId });
  await addTestRecoveryCode(rig.root, rig.instance.deps.keys.recoveryCode, id, RECOVERY);
  return id;
}

describe.each(HOSTS)('an account with only a passkey, $state (AUTH-07)', ({ state, rpId }) => {
  it('opens no session with the password alone', async () => {
    const label = `alone-${state}`;
    const id = await keyed(label, rpId);
    const response = await login(label);
    expect(await response.json()).toEqual({
      status: 'code_required',
      challenge: expect.stringMatching(/^kro_chl_/),
      methods: state === 'working' ? ['passkey', 'recovery_code'] : ['recovery_code'],
      appOff: false,
    });
    expect(response.headers.getSetCookie()).toEqual([]);
    expect(await sessionCount(id)).toBe(0);
  });

  it('opens none after a password reset, also when that was its first password', async () => {
    for (const first of [false, true]) {
      const label = `reset-${state}-${first ? 'first' : 'later'}`;
      const id = await keyed(label, rpId);
      if (first) await rig.rows(sql`update users set password_hash = null where id = ${id}`);
      const [row] = await rig.rows(sql<{ password_hash: string | null }>`
        select password_hash from users where id = ${id}`);
      const token = issueResetToken(rig.instance.deps.keys.reset, {
        userId: id,
        passwordHash: row?.password_hash ?? null,
        restored: NEVER_RESTORED,
        now: rig.now(),
      });
      const response = await post(rig, 'password', { token, password: 'a brand new passphrase' });
      expect(await response.json()).toEqual({ setup: false });
      expect(response.headers.getSetCookie()).toEqual([]);
      expect(await sessionCount(id)).toBe(0);
    }
  });

  it('gets no setup link, and one from before the passkey is dead', async () => {
    for (const event of [true, false]) {
      const who = await newPerson(rig, `linked-${state}-${event}`);
      const token = await mailedLink(rig, who.cookie);
      await addTestPasskey(rig.root, who.id, { rpId, event });
      const opened = await openLink(rig, token);
      expect(opened.status).toBe(400);
      expect(opened.headers.getSetCookie()).toEqual([]);
      expect((await post(rig, 'setup-link', undefined, who.cookie)).status).toBe(409);
    }
  });

  it('loses a right to set up that was given before the passkey', async () => {
    const who = await newPerson(rig, `right-${state}`);
    const cookie = cookieOf(await openLink(rig, await mailedLink(rig, who.cookie)));
    expect(await me(rig, cookie)).toMatchObject({ setupUntil: expect.any(String) });
    await addTestPasskey(rig.root, who.id, { rpId });
    expect(await me(rig, cookie)).toMatchObject({ setupUntil: null });
    expect((await post(rig, 'totp/start', {}, cookie)).status).toBe(422);
  });

  it('lets a recovery code in, which can then set up an authenticator app', async () => {
    const label = `recovered-${state}`;
    const id = await keyed(label, rpId);
    const response = await signIn(rig, label, { method: 'recovery_code', code: RECOVERY });
    expect(response.status).toBe(200);
    const cookie = cookieOf(response);
    expect(await me(rig, cookie)).toEqual({
      ...{ state, totp: 'none', recoveryCodesLeft: 0, needed: false },
      passkeys: state === 'working' ? { counting: 1, stale: 0 } : { counting: 0, stale: 1 },
      setupUntil: expect.any(String),
    });
    expect(await finish(rig, cookie, await begin(rig, cookie))).toBeNull();
    const events = await rig.rows(sql`
      select kind from security_events where user_id = ${id} and kind like 'user.%' order by id`);
    expect(events).toEqual([
      { kind: 'user.second_factor_added' },
      { kind: 'user.second_factor_added' },
    ]);
  });

  it('takes no authenticator code, and counts none as wrong', async () => {
    const label = `typed-${state}`;
    const id = await keyed(label, rpId);
    const response = await signIn(rig, label, { method: 'totp', code: '123456' });
    expect(response.status).toBe(422);
    expect((await errorOf(response)).details).toEqual([{ path: 'body.code', code: 'incorrect' }]);
    expect(await codeCounts(rig.root, id)).toMatchObject({ totp_failures: 0 });
    expect(await sessionCount(id)).toBe(0);
  });

  it('confirms nothing with the password alone in an open session', async () => {
    const newPassword = 'a brand new passphrase';
    const code = '123456';
    const attempts = [
      { path: 'reauthenticate', body: { password: PASSWORD }, status: 401 },
      { path: 'reauthenticate', body: { password: PASSWORD, code }, status: 401 },
      {
        path: 'password/change',
        body: { currentPassword: PASSWORD, newPassword },
        status: 422,
      },
      { path: 'totp/start', body: { password: PASSWORD }, status: 422 },
      { path: 'recovery-codes', body: { password: PASSWORD, code }, status: 422 },
      { path: 'totp/remove', body: { password: PASSWORD, code }, status: 409 },
    ];
    for (const [at, { path, body, status }] of attempts.entries()) {
      const who = await newPerson(rig, `open-${state}-${at}`);
      await addTestPasskey(rig.root, who.id, { rpId });
      expect((await post(rig, path, body, who.cookie)).status).toBe(status);
      expect(await codeCounts(rig.root, who.id)).toMatchObject({ totp_failures: 0 });
      const [{ failed } = { failed: -1 }] = await rig.rows(sql<{ failed: number }>`
        select count(*)::int as failed from security_events
         where user_id = ${who.id} and kind = 'auth.reauth_failed'`);
      expect(failed).toBe(status === 409 ? 0 : 1);
    }
  });
});

describe('an account with a passkey and an app (AUTH-07)', () => {
  it('offers every kind that works, the passkey first', async () => {
    const who = await withFactor(rig, 'both');
    await addTestPasskey(rig.root, who.id);
    expect(await (await login('both')).json()).toMatchObject({
      methods: ['passkey', 'totp', 'recovery_code'],
    });
    const code = codeFor(rig, who.secret);
    expect((await signIn(rig, 'both', { method: 'totp', code })).status).toBe(200);
  });

  it('says when the app is switched off beside a passkey', async () => {
    const who = await withFactor(rig, 'app-off');
    await addTestPasskey(rig.root, who.id);
    await setWrongCodes(rig.root, who.id, 'totp', 100);
    await rig.rows(sql`update users set totp_off_at = now() where id = ${who.id}`);
    expect(await (await login('app-off')).json()).toMatchObject({
      ...{ methods: ['passkey', 'recovery_code'], appOff: true },
    });
  });

  it('is asked for a second factor when all that is left of it is switched off', async () => {
    const who = await withFactor(rig, 'switched-off');
    await setWrongCodes(rig.root, who.id, 'totp', 100);
    await rig.rows(sql`
      update users set totp_off_at = now(), recovery_off_at = now() where id = ${who.id}`);
    expect(await (await login('switched-off')).json()).toMatchObject({
      ...{ status: 'code_required', methods: [] },
    });
  });
});

describe('a passkey that comes while the password is checked (AUTH-07)', () => {
  it('is asked for', async () => {
    const id = await createTestUser(rig.db, 'beside');
    const other = await createTestUser(rig.db, 'beside-other');
    const passkey = await addTestPasskey(rig.root, other);
    const response = await whileHeld(
      rig.root,
      async (trx) => {
        await trx.selectFrom('users').select('id').where('id', '=', id).forUpdate().execute();
        await trx
          .updateTable('user_passkeys')
          .set({ user_id: id })
          .where('id', '=', passkey.id)
          .execute();
      },
      () => login('beside'),
    );
    expect(await response.json()).toMatchObject({ status: 'code_required' });
    expect(await sessionCount(id)).toBe(0);
  });
});

import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { pino } from 'pino';
import { Temporal } from 'temporal-polyfill';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  type Auth,
  app,
  BASE,
  create,
  draft,
  errorOf,
  keyring,
  owner,
  ownerAuth,
  PASSWORD,
  recoveryKey,
  requested,
  SYSTEM,
  startPosts,
  stopPosts,
} from '../../../flow/posts/testing.ts';
import {
  addMember,
  decideCall,
  decided,
  openRequestOf,
  reauthenticatedHoursAgo,
  setPolicy,
} from '../../../steps/approvals/testing.ts';
import { whileHeld } from '../../../testing/lock-wait.ts';
import { REAUTH_MAX_FAILURES } from '../reauth.ts';
import {
  addTestFactor,
  addTestRecoveryCode,
  codeCounts,
  setWrongCodes,
  type TestFactor,
} from './testing.ts';

const WRONG = 'not the right password';
const NEW_PASSWORD = 'a brand new passphrase';
const RECOVERY = 'K7QW3MZX9D2HT5VB';

let test: TestDatabase;
let now = Temporal.Now.instant();

interface Person {
  readonly id: string;
  readonly label: string;
  readonly auth: Auth;
  readonly factor: TestFactor;
}

function cookieOf(auth: Auth): string {
  if (!('cookie' in auth)) throw new Error('not a session');
  return auth.cookie;
}

async function post(path: string, body: unknown, auth?: Auth): Promise<Response> {
  return await app.request(`${BASE}/v1/auth/${path}`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      ...(auth === undefined ? {} : { cookie: cookieOf(auth), origin: BASE }),
    },
    body: JSON.stringify(body),
  });
}

async function person(label: string): Promise<Person> {
  const { id, auth } = await addMember(label, true);
  await reauthenticatedHoursAgo(id, 13);
  const factor = await addTestFactor(owner, keyring, id);
  await addTestRecoveryCode(owner, recoveryKey, id, RECOVERY);
  return { id, label, auth, factor };
}

function confirm(who: Person, code?: string, password = PASSWORD): Promise<Response> {
  return post('reauthenticate', { password, code }, who.auth);
}

function changePassword(who: Person, code?: string, currentPassword = PASSWORD) {
  return post('password/change', { currentPassword, newPassword: NEW_PASSWORD, code }, who.auth);
}

function wrongCode({ factor }: Person): string {
  const near = new Set([-1, 0, 1].map((steps) => factor.codeAt(now, steps)));
  return ['000000', '111111', '222222', '333333'].find((code) => !near.has(code)) ?? '';
}

function sessionOf(userId: string) {
  return owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('sessions')
      .select(['opened_with', 'reauthenticated_at'])
      .where('user_id', '=', userId)
      .execute(),
  );
}

async function failuresOf(userId: string): Promise<unknown[]> {
  const rows = await owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('security_events')
      .select('detail')
      .where('user_id', '=', userId)
      .where('kind', '=', 'auth.reauth_failed')
      .orderBy('id')
      .execute(),
  );
  return rows.map((row) => (row.detail as { reason: unknown }).reason);
}

async function answerOf(response: Response) {
  const { code, message, details } = await errorOf(response);
  return { status: response.status, code, message, details };
}

async function signInWithRecoveryCode(who: Person): Promise<Person> {
  const login = await post('login', { email: `${who.label}@example.test`, password: PASSWORD });
  const { challenge } = (await login.json()) as { challenge: string };
  const response = await post('login/code', {
    challenge,
    method: 'recovery_code',
    code: RECOVERY,
  });
  expect(response.status).toBe(200);
  return { ...who, auth: { cookie: response.headers.getSetCookie()[0]?.split(';')[0] ?? '' } };
}

beforeAll(async () => {
  test = await startTestDatabase();
  await startPosts(test, pino({ level: 'silent' }), () => now);
});

afterAll(async () => {
  await stopPosts();
  await test?.stop();
});

beforeEach(async () => {
  now = Temporal.Now.instant();
  await setPolicy({ mode: 'required', required_approvals: 1, allow_self_approval: false });
});

describe('confirming in an open session with a second factor (AUTH-06)', () => {
  it('needs the password and the code, and sets the count back to zero', async () => {
    const who = await person('confirms');
    await setWrongCodes(owner, who.id, 'totp', 3);
    await setWrongCodes(owner, who.id, 'recovery_code', 2);
    const response = await confirm(who, who.factor.codeAt(now));
    expect(response.status).toBe(200);
    expect(await sessionOf(who.id)).toEqual([
      { opened_with: 'password', reauthenticated_at: new Date(now.epochMilliseconds) },
    ]);
    expect(await codeCounts(owner, who.id)).toMatchObject({
      totp_failures: 0,
      recovery_failures: 2,
    });
  });

  it('gives a wrong password, a wrong code, a used code and no code the same answer', async () => {
    const who = await person('uniform');
    const used = who.factor.codeAt(now);
    expect((await confirm(who, used)).status).toBe(200);
    now = now.add({ seconds: 1 });
    const answers = [
      await answerOf(await confirm(who, who.factor.codeAt(now, 1), WRONG)),
      await answerOf(await confirm(who, wrongCode(who))),
      await answerOf(await confirm(who, used)),
      await answerOf(await confirm(who)),
    ];
    for (const answer of answers) {
      expect(answer).toEqual({
        status: 401,
        code: 'unauthenticated',
        message: 'The password or the code is incorrect.',
        details: undefined,
      });
    }
    expect(await failuresOf(who.id)).toEqual([
      'invalid_credentials',
      'invalid_code',
      'invalid_code',
      'invalid_code',
    ]);
    expect((await codeCounts(owner, who.id)).totp_failures).toBe(2);
  });

  it('ends the session at the fifth failure, wrong codes and passwords counted together', async () => {
    const who = await person('ended');
    for (let i = 1; i < REAUTH_MAX_FAILURES; i++) {
      const wrongPassword = i % 2 === 0;
      const response = wrongPassword
        ? await confirm(who, who.factor.codeAt(now), WRONG)
        : await changePassword(who, wrongCode(who));
      expect(response.status).toBe(wrongPassword ? 401 : 422);
    }
    expect(await sessionOf(who.id)).toHaveLength(1);
    const last = await confirm(who, wrongCode(who));
    expect(last.status).toBe(401);
    expect((await errorOf(last)).message).toBe('Too many failed attempts: sign in again.');
    expect(await sessionOf(who.id)).toEqual([]);
  });

  it('does not take a recovery code', async () => {
    const who = await person('no-recovery');
    expect((await confirm(who, RECOVERY)).status).toBe(401);
    expect((await changePassword(who, RECOVERY)).status).toBe(422);
    const back = await signInWithRecoveryCode(who);
    expect(await sessionOf(back.id)).toHaveLength(2);
  });

  it('refuses the right code while the authenticator app is switched off', async () => {
    const who = await person('switched-off');
    await setWrongCodes(owner, who.id, 'totp', 99);
    expect((await confirm(who, wrongCode(who))).status).toBe(401);
    expect(await codeCounts(owner, who.id)).toMatchObject({ totp_failures: 100, totp_off: true });
    expect((await confirm(who, who.factor.codeAt(now))).status).toBe(401);
    expect(await failuresOf(who.id)).toEqual(['invalid_code', 'invalid_code']);
    expect((await codeCounts(owner, who.id)).totp_failures).toBe(100);
    const me = await app.request(`${BASE}/v1/me`, { headers: { cookie: cookieOf(who.auth) } });
    expect(await me.json()).toMatchObject({ secondFactor: { totp: 'off' } });
  });

  it('does not wait for the account counter', async () => {
    const who = await person('no-wait');
    await setWrongCodes(owner, who.id, 'totp', 9);
    expect((await confirm(who, wrongCode(who))).status).toBe(401);
    expect((await confirm(who, who.factor.codeAt(now))).status).toBe(200);
  });

  it('ignores a code on an account without a second factor', async () => {
    const { id, auth } = await addMember('plain', true);
    const response = await post('reauthenticate', { password: PASSWORD, code: '123456' }, auth);
    expect(response.status).toBe(200);
    expect(await failuresOf(id)).toEqual([]);
    expect((await codeCounts(owner, id)).totp_failures).toBe(0);
  });

  it.each([
    { route: 'reauthenticate', status: 401, attempt: confirm },
    { route: 'password/change', status: 422, attempt: changePassword },
  ])(
    'stamps an attempt $route refused with the time it was judged',
    async ({ route, status, attempt }) => {
      const who = await person(`stamped-${route.length}`);
      const later = now.add({ minutes: 1 });
      const response = await whileHeld(
        owner,
        (trx) =>
          trx.selectFrom('users').select('id').where('id', '=', who.id).forUpdate().execute(),
        () => attempt(who, wrongCode(who)),
        () => {
          now = later;
        },
      );
      expect(response.status).toBe(status);
      const stamps = await owner.withActor(SYSTEM, (trx) =>
        trx
          .selectFrom('security_events')
          .select('occurred_at')
          .where('user_id', '=', who.id)
          .where('kind', '=', 'auth.reauth_failed')
          .execute(),
      );
      expect(stamps).toEqual([{ occurred_at: new Date(later.epochMilliseconds) }]);
    },
  );

  it('waits while the operator holds the row of the account', async () => {
    const who = await person('held');
    const response = await whileHeld(
      owner,
      (trx) => trx.selectFrom('users').select('id').where('id', '=', who.id).forUpdate().execute(),
      () => confirm(who, who.factor.codeAt(now)),
    );
    expect(response.status).toBe(200);
  });
});

describe('changing the password with a second factor (AUTH-06)', () => {
  it('needs the code too', async () => {
    const who = await person('changes');
    const refused = await changePassword(who);
    expect(await answerOf(refused)).toEqual({
      status: 422,
      code: 'unprocessable',
      message: 'The password or the code is incorrect.',
      details: [{ path: 'body.currentPassword', code: 'incorrect' }],
    });
    expect((await changePassword(who, who.factor.codeAt(now))).status).toBe(204);
  });
});

describe('a session opened with a recovery code (AUTH-06)', () => {
  it('approves only after the password and an authenticator code', async () => {
    const who = await signInWithRecoveryCode(await person('lost-phone'));
    const request = await openRequestOf(await requested(await create(ownerAuth, draft())));
    const refused = await decideCall(request, 'approve', who.auth);
    expect(refused.status).toBe(403);
    expect((await errorOf(refused)).message).toMatch(/^Reauthentication required/);

    expect((await confirm(who, who.factor.codeAt(now))).status).toBe(200);
    expect(await decided(request, 'approve', who.auth)).toMatchObject({ state: 'approved' });
  });
});

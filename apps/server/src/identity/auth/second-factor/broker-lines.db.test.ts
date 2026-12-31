import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { PASSWORD } from '../../../base/http/testing.ts';
import { installJobQueue } from '../../../infrastructure/jobs/job-queue.ts';
import {
  begin,
  codeFor,
  cookieOf,
  eventsOf,
  post,
  type SetupRig,
  setupRig,
  signIn,
  withFactor,
  withRight,
} from './testing/setup-rig.ts';

const WRONG = 'not the right password';
const PLACES = 5;

let test: TestDatabase;
let rig: SetupRig;
let people = 0;

beforeAll(async () => {
  test = await startTestDatabase();
  rig = setupRig(test);
  await installJobQueue(test.ownerUrl, rig.root);
});

afterEach(() => rig.broker.release());

afterAll(async () => {
  await rig?.stop();
  await test?.stop();
});

type Coded = Awaited<ReturnType<typeof withFactor>>;

const person = () => withFactor(rig, `lined-${++people}`);

async function otherSession(who: Coded): Promise<string> {
  const typed = { method: 'recovery_code', code: who.codes[0] ?? '' };
  return cookieOf(await signIn(rig, who.label, typed));
}

const proofOf = (who: Coded) => ({ password: PASSWORD, code: codeFor(rig, who.secret) });

const reauthenticate = (who: Coded, cookie: string) => () =>
  post(rig, 'reauthenticate', proofOf(who), cookie);

const codeSignIn = (who: Coded) => () =>
  signIn(rig, who.label, { method: 'totp', code: codeFor(rig, who.secret) });

const CASES = {
  'one session that confirms': async () => {
    const who = await person();
    const other = await otherSession(who);
    return { fill: reauthenticate(who, who.cookie), beside: reauthenticate(who, other) };
  },
  'one session that finishes a setup': async () => {
    const who = await person();
    const other = await otherSession(who);
    const { setup, secret } = await begin(rig, who.cookie, proofOf(who));
    const body = { setup, code: codeFor(rig, secret, 5) };
    return {
      fill: () => post(rig, 'totp/confirm', body, who.cookie),
      beside: reauthenticate(who, other),
    };
  },
  'one person who signs in, whatever the challenge': async () => {
    const who = await person();
    return { fill: codeSignIn(who), beside: codeSignIn(await person()) };
  },
};

describe('the line in front of the broker (AUTH-06)', () => {
  it.each(Object.entries(CASES))('checks one code at a time for %s', async (_, prepare) => {
    const { fill, beside } = await prepare();
    const held = rig.broker.hold('totp.check');
    const sent = Array.from({ length: PLACES + 1 }, fill);
    const answered: number[] = [];
    for (const one of sent) void one.then(({ status }) => answered.push(status));
    const first = await Promise.race(sent);
    expect(first.headers.get('retry-after')).toBe('5');
    expect(held.asked()).toBe(1);
    const another = beside();
    await vi.waitFor(() => expect(held.asked()).toBe(2));
    expect(answered).toEqual([429]);
    held.release();
    await Promise.all([another, ...sent]);
  });

  it('makes one secret at a time, which holds up no other session of the person', async () => {
    const who = await person();
    const other = await otherSession(who);
    const before = await eventsOf(rig, who.id);
    const held = rig.broker.hold('totp.start');
    const start = () => post(rig, 'totp/start', { password: WRONG }, who.cookie);
    const sent = Array.from({ length: PLACES + 1 }, start);
    expect((await Promise.race(sent)).status).toBe(429);
    expect(held.asked()).toBe(1);
    expect((await reauthenticate(who, other)()).status).toBe(200);
    held.release();
    await Promise.all(sent);
    const failed = (await eventsOf(rig, who.id)).slice(before.length);
    expect(failed.filter((kind) => kind === 'auth.reauth_failed')).toHaveLength(PLACES);
    const secrets = await rig.rows(sql`select id from user_totp_seeds where user_id = ${who.id}`);
    expect(secrets).toHaveLength(1 + PLACES);
  });

  it('lets a session add a passkey while its setup of an app waits for the broker', async () => {
    const who = await withRight(rig, `lined-${++people}`);
    const held = rig.broker.hold('totp.start');
    const start = () => post(rig, 'totp/start', {}, who.cookie);
    const sent = Array.from({ length: PLACES + 1 }, start);
    expect((await Promise.race(sent)).status).toBe(429);
    expect((await post(rig, 'passkeys/options', {}, who.cookie)).status).toBe(200);
    held.release();
    await Promise.all(sent);
  });

  it('turns a challenge away that is over before it asks the broker', async () => {
    const who = await person();
    const login = await post(rig, 'login', {
      email: `${who.label}@example.test`,
      password: PASSWORD,
    });
    const { challenge } = (await login.json()) as { challenge: string };
    const change = { currentPassword: PASSWORD, newPassword: 'a brand new passphrase' };
    const body = { ...change, code: codeFor(rig, who.secret) };
    expect((await post(rig, 'password/change', body, who.cookie)).status).toBe(204);
    const held = rig.broker.hold('totp.check');
    const typed = { challenge, method: 'totp', code: codeFor(rig, who.secret, 1) };
    expect((await post(rig, 'login/code', typed)).status).toBe(401);
    expect(held.asked()).toBe(0);
  });
});

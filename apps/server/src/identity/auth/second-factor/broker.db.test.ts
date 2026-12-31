import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { errorOf, PASSWORD } from '../../../base/http/testing.ts';
import { installJobQueue } from '../../../infrastructure/jobs/job-queue.ts';
import {
  begin,
  codeFor,
  eventsOf,
  finish,
  me,
  post,
  type SetupRig,
  setupRig,
  signIn,
  withFactor,
  withRight,
} from './testing/setup-rig.ts';
import { codeCounts } from './testing.ts';

const WRONG = 'not the right password';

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

type Coded = Awaited<ReturnType<typeof withFactor>>;

const person = () => withFactor(rig, `behind-${++people}`);

async function stateOf(id: string) {
  const [step] = await rig.rows(
    sql`select totp_last_step, totp_seed_id from users where id = ${id}`,
  );
  const sessions = await rig.rows(sql`select id from sessions where user_id = ${id}`);
  return {
    step,
    sessions,
    events: await eventsOf(rig, id),
    counts: await codeCounts(rig.root, id),
  };
}

async function expectUnavailable(response: Response): Promise<void> {
  expect(response.status).toBe(503);
  expect((await errorOf(response)).code).toBe('unavailable');
}

const seedsOf = (id: string) =>
  rig.rows<{ id: string }>(sql`select id from user_totp_seeds where user_id = ${id}`);

describe('while the broker does not answer (AUTH-06)', () => {
  it('opens no session for a code of the app, counts nothing and takes the code afterwards', async () => {
    const who = await person();
    const typed = { method: 'totp', code: codeFor(rig, who.secret) };
    const before = await stateOf(who.id);
    await rig.broker.whileDown(async () => expectUnavailable(await signIn(rig, who.label, typed)));
    expect(await stateOf(who.id)).toEqual(before);
    expect((await signIn(rig, who.label, typed)).status).toBe(200);
  });

  it('still signs a person in with a recovery code', async () => {
    const who = await person();
    const typed = { method: 'recovery_code', code: who.codes[0] ?? '' };
    const response = await rig.broker.whileDown(() => signIn(rig, who.label, typed));
    expect(response.status).toBe(200);
  });

  it.each(['reauthenticate', 'totp/start', 'totp/remove', 'recovery-codes', 'passkeys/options'])(
    'answers every password the same with a code beside it, and counts none: %s',
    async (path) => {
      const who = await person();
      const code = codeFor(rig, who.secret);
      const before = await stateOf(who.id);
      await rig.broker.whileDown(async () => {
        await expectUnavailable(await post(rig, path, { password: WRONG, code }, who.cookie));
        await expectUnavailable(await post(rig, path, { password: PASSWORD, code }, who.cookie));
      });
      expect(await stateOf(who.id)).toEqual(before);
      expect((await post(rig, path, { password: PASSWORD, code }, who.cookie)).status).toBe(200);
    },
  );

  it('changes no password with a code', async () => {
    const who = await person();
    const change = { currentPassword: PASSWORD, newPassword: 'a brand new passphrase' };
    const body = { ...change, code: codeFor(rig, who.secret) };
    await rig.broker.whileDown(async () =>
      expectUnavailable(await post(rig, 'password/change', body, who.cookie)),
    );
    expect((await post(rig, 'password/change', body, who.cookie)).status).toBe(204);
  });

  it('starts no setup, and lets one that was started finish afterwards', async () => {
    const who = await withRight(rig, `behind-${++people}`);
    await rig.broker.whileDown(async () =>
      expectUnavailable(await post(rig, 'totp/start', {}, who.cookie)),
    );
    expect(await seedsOf(who.id)).toEqual([]);
    const started = await begin(rig, who.cookie);
    const body = { setup: started.setup, code: codeFor(rig, started.secret) };
    await rig.broker.whileDown(async () =>
      expectUnavailable(await post(rig, 'totp/confirm', body, who.cookie)),
    );
    expect(await me(rig, who.cookie)).toMatchObject({ totp: 'none' });
    expect(await finish(rig, who.cookie, started)).toHaveLength(10);
  });
});

describe('a refusal that counts as no failure (AUTH-06)', () => {
  it('comes before a new secret is made', async () => {
    const who = await person();
    const before = await seedsOf(who.id);
    expect((await post(rig, 'totp/start', {}, who.cookie)).status).toBe(422);
    expect(await seedsOf(who.id)).toEqual(before);
  });

  it('makes no secret for a request that finds the line full', async () => {
    const who = await person();
    const before = (await seedsOf(who.id)).length;
    const wrong = () => post(rig, 'totp/start', { password: WRONG }, who.cookie);
    const answers = await Promise.all(Array.from({ length: 20 }, wrong));
    const turnedAway = answers.filter(({ status }) => status === 429).length;
    expect(turnedAway).toBeGreaterThan(0);
    const made = (await seedsOf(who.id)).length - before;
    expect(made).toBeLessThanOrEqual(answers.length - turnedAway);
  });

  it('asks the broker one thing at a time for one session', async () => {
    const who = await withRight(rig, `behind-${++people}`);
    const start = () => post(rig, 'totp/start', {}, who.cookie);
    const statuses = (await Promise.all(Array.from({ length: 20 }, start))).map((r) => r.status);
    expect(new Set(statuses)).toEqual(new Set([200, 429]));
    expect(await seedsOf(who.id)).toHaveLength(statuses.filter((status) => status === 200).length);
  });
});

function switchedOn(who: Coded, on: boolean) {
  return rig.rows(sql`
    update users set totp_off_at = ${on ? null : new Date(0)}, totp_failures = ${on ? 0 : 100}
     where id = ${who.id}`);
}

describe('an app that changes between the check of a code and the lock (AUTH-06)', () => {
  const swapped = async (who: Coded) => {
    const [seed] = await rig.rows<{ id: string }>(sql`
      insert into user_totp_seeds (user_id, ciphertext, nonce, wrapped_dek, kek_version)
      select user_id, ciphertext, nonce, wrapped_dek, kek_version from user_totp_seeds
       where user_id = ${who.id} limit 1 returning id`);
    await rig.rows(sql`update users set totp_seed_id = ${seed?.id} where id = ${who.id}`);
  };

  const removed = (who: Coded) =>
    rig.rows(sql`update users set totp_seed_id = null where id = ${who.id}`);

  it.each([
    ['replaced', swapped],
    ['switched off', (who: Coded) => switchedOn(who, false)],
    ['removed', removed],
  ])(
    'counts nothing in an open session, whatever the password, when it is %s',
    async (_, change) => {
      const who = await person();
      const [seed] = await seedsOf(who.id);
      const body = (password: string) => ({ password, code: codeFor(rig, who.secret) });
      const { events, sessions } = await stateOf(who.id);
      const back = () =>
        rig.rows(sql`update users set totp_seed_id = ${seed?.id}, totp_off_at = null,
                                    totp_failures = 0 where id = ${who.id}`);
      for (const password of [WRONG, PASSWORD]) {
        rig.broker.onceChecked(() => change(who));
        const response = await post(rig, 'reauthenticate', body(password), who.cookie);
        expect(response.status).toBe(409);
        await back();
      }
      expect(await stateOf(who.id)).toMatchObject({ events, sessions });
      expect((await post(rig, 'reauthenticate', body(PASSWORD), who.cookie)).status).toBe(200);
    },
  );

  it('makes a sign-in start again', async () => {
    const who = await person();
    const typed = { method: 'totp', code: codeFor(rig, who.secret) };
    const { events, counts, sessions } = await stateOf(who.id);
    rig.broker.onceChecked(() => swapped(who));
    expect((await signIn(rig, who.label, typed)).status).toBe(401);
    expect(await stateOf(who.id)).toMatchObject({ events, counts, sessions });
    expect((await signIn(rig, who.label, typed)).status).toBe(200);
  });

  it('refuses a code as switched off when the app was switched off meanwhile', async () => {
    const who = await person();
    const typed = { method: 'totp', code: codeFor(rig, who.secret) };
    rig.broker.onceChecked(() => switchedOn(who, false));
    const refused = await signIn(rig, who.label, typed);
    expect((await errorOf(refused)).details).toEqual([{ path: 'body.code', code: 'switched_off' }]);
    await switchedOn(who, true);
    expect((await signIn(rig, who.label, typed)).status).toBe(200);
  });

  it('refuses a setup when the account changed meanwhile, and leaves its secret unused', async () => {
    const who = await withRight(rig, `behind-${++people}`);
    const started = await begin(rig, who.cookie);
    rig.broker.onceChecked(() =>
      rig.rows(sql`insert into security_events (user_id, kind)
                   values (${who.id}, 'user.second_factor_removed')`),
    );
    const body = { setup: started.setup, code: codeFor(rig, started.secret) };
    const refused = await post(rig, 'totp/confirm', body, who.cookie);
    expect((await errorOf(refused)).details).toEqual([
      { path: 'body.code', code: 'setup_expired' },
    ]);
    expect(await me(rig, who.cookie)).toMatchObject({ totp: 'none' });
  });
});

describe('the secret in use (AUTH-06)', () => {
  const inUse = async (id: string) =>
    (
      await rig.rows<{ id: string | null }>(
        sql`select totp_seed_id as id from users where id = ${id}`,
      )
    )[0]?.id;

  it('changes with the app, and is none once the app is removed', async () => {
    const who = await person();
    const first = await inUse(who.id);
    const proof = (secret: string) => ({ password: PASSWORD, code: codeFor(rig, secret) });
    const started = await begin(rig, who.cookie, proof(who.secret));
    expect(await inUse(who.id)).toBe(first);
    await finish(rig, who.cookie, started);
    const second = await inUse(who.id);
    expect(second).not.toBe(first);
    expect((await seedsOf(who.id)).map(({ id }) => id).sort()).toEqual([first, second].sort());
    rig.tick({ seconds: 60 });
    const removed = await post(rig, 'totp/remove', proof(started.secret), who.cookie);
    expect(removed.status).toBe(200);
    expect(await inUse(who.id)).toBeNull();
  });
});

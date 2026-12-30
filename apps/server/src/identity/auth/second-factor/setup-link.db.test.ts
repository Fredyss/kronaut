import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestUser, errorOf, PASSWORD } from '../../../base/http/testing.ts';
import { installJobQueue } from '../../../infrastructure/jobs/job-queue.ts';
import { issueResetToken } from '../one-time-tokens/reset-token.ts';
import { NEVER_RESTORED } from '../testing.ts';
import {
  begin,
  cookieOf,
  eventsOf,
  finish,
  mailedLink,
  me,
  newPerson,
  openLink,
  post,
  type SetupRig,
  setupRig,
  withFactor,
} from './testing/setup-rig.ts';

const NEW_PASSWORD = 'a brand new passphrase';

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

async function expectDead(token: string): Promise<void> {
  const response = await openLink(rig, token);
  expect(response.status).toBe(400);
  expect(response.headers.getSetCookie()).toEqual([]);
}

describe('mailing a setup link (AUTH-06)', () => {
  it('goes to the own address in the own language and records it', async () => {
    const who = await newPerson(rig, 'mailed');
    await rig.rows(sql`update users set ui_locale = 'sk' where id = ${who.id}`);
    await mailedLink(rig, who.cookie);
    const mail = rig.sent.at(-1);
    expect(mail?.to).toBe('mailed@example.test');
    expect(mail?.subject).toBe('Nastavte si druhý krok prihlásenia do Kronautu');
    expect(mail?.text).toContain('https://kronaut.example.test/setup-link#token=kro_sul_');
    expect(await eventsOf(rig, who.id)).toContain('user.setup_link_mailed');
  });

  it('gives the session that asked no right to set one up', async () => {
    const who = await newPerson(rig, 'asking');
    await mailedLink(rig, who.cookie);
    expect(await me(rig, who.cookie)).toMatchObject({ setupUntil: null });
    const refused = await post(rig, 'totp/start', {}, who.cookie);
    expect(refused.status).toBe(403);
    expect((await errorOf(refused)).details).toEqual([
      { path: 'authorization', code: 'setup_link_needed' },
    ]);
  });

  it('does not take the password alone for the right', async () => {
    const who = await newPerson(rig, 'password-only');
    const refused = await post(rig, 'totp/start', { password: PASSWORD }, who.cookie);
    expect(refused.status).toBe(403);
  });

  it('goes out once a minute', async () => {
    const who = await newPerson(rig, 'impatient');
    await mailedLink(rig, who.cookie);
    const mails = rig.sent.length;
    const second = await post(rig, 'setup-link', undefined, who.cookie);
    expect(second.status).toBe(429);
    expect(Number(second.headers.get('retry-after'))).toBeGreaterThan(50);
    expect(rig.sent).toHaveLength(mails);
    rig.tick({ seconds: 61 });
    await mailedLink(rig, who.cookie);
  });

  it('says so when the mail was not sent', async () => {
    const who = await newPerson(rig, 'unsent');
    rig.mailWorks(false);
    const response = await post(rig, 'setup-link', undefined, who.cookie);
    rig.mailWorks(true);
    expect(await response.json()).toEqual({ mailed: false });
  });

  it('is refused on an account that has a second factor', async () => {
    const who = await withFactor(rig, 'has-one');
    expect((await post(rig, 'setup-link', undefined, who.cookie)).status).toBe(409);
  });
});

describe('opening a setup link (AUTH-06)', () => {
  it('works once, with the password, and gives the right for 15 minutes', async () => {
    const who = await newPerson(rig, 'opening');
    const token = await mailedLink(rig, who.cookie);
    const opened = await openLink(rig, token);
    expect(opened.status).toBe(204);
    const state = await me(rig, cookieOf(opened));
    const until = Date.parse(state?.setupUntil ?? '') - rig.now().epochMilliseconds;
    expect(until).toBeGreaterThan(14 * 60_000);
    expect(until).toBeLessThanOrEqual(15 * 60_000);
    expect(await eventsOf(rig, who.id)).toContain('user.setup_link_opened');
    await expectDead(token);
    rig.tick({ minutes: 15 });
    expect(await me(rig, cookieOf(opened))).toMatchObject({ setupUntil: null });
    expect((await post(rig, 'totp/start', {}, cookieOf(opened))).status).toBe(403);
  });

  it('opens one session when it is opened twice at once', async () => {
    const who = await newPerson(rig, 'double');
    const token = await mailedLink(rig, who.cookie);
    const answers = await Promise.all([openLink(rig, token), openLink(rig, token)]);
    expect(answers.map(({ status }) => status).sort()).toEqual([204, 400]);
  });

  it('refuses a wrong password, counts it like one at sign-in, and stays usable', async () => {
    const who = await newPerson(rig, 'mistyped');
    const token = await mailedLink(rig, who.cookie);
    for (let count = 0; count < 5; count++) {
      const wrong = await openLink(rig, token, 'not the right password');
      expect(wrong.status).toBe(422);
      expect((await errorOf(wrong)).details).toEqual([
        { path: 'body.password', code: 'incorrect' },
      ]);
    }
    const [count] = await rig.rows(sql<{ wrong: number }>`
      select max(tokens)::int as wrong from rate_buckets where key like 'endpoint:login:account:%'`);
    expect(count?.wrong).toBe(5);
    await rig.rows(sql`update rate_buckets set blocked_until = now() + interval '1 minute'`);
    expect((await openLink(rig, token)).status).toBe(429);
    const login = { email: 'mistyped@example.test', password: PASSWORD };
    expect((await post(rig, 'login', login)).status).toBe(429);
    await rig.rows(sql`update rate_buckets set blocked_until = null`);
    expect((await openLink(rig, token)).status).toBe(204);
  });

  it('counts a wrong password together with sign-in when the address was stored in an older spelling', async () => {
    const who = await newPerson(rig, 'older-spelling');
    const stored = 'jan@žilina.test';
    await rig.rows(
      sql`update users set email = ${stored}, email_normalized = ${stored} where id = ${who.id}`,
    );
    const token = await mailedLink(rig, who.cookie);
    await rig.rows(sql`delete from rate_buckets`);
    expect((await openLink(rig, token, 'not the right password')).status).toBe(422);
    const login = { email: 'jan@xn--ilina-tib.test', password: 'not the right password' };
    expect((await post(rig, 'login', login)).status).toBe(401);
    const counters = await rig.rows(sql`
      select tokens::int as wrong from rate_buckets where key like 'endpoint:login:account:%'`);
    expect(counters).toEqual([{ wrong: 2 }]);
  });

  it('answers a used link without looking at the password or counting it', async () => {
    const who = await newPerson(rig, 'used-link');
    const token = await mailedLink(rig, who.cookie);
    expect((await openLink(rig, token)).status).toBe(204);
    const counts = () => rig.rows(sql`select key, tokens from rate_buckets order by key`);
    const before = await counts();
    expect((await openLink(rig, token, 'not the right password')).status).toBe(400);
    expect((await openLink(rig, token)).status).toBe(400);
    expect(await counts()).toEqual(before);
  });

  it('is over after 15 minutes', async () => {
    const who = await newPerson(rig, 'late');
    const token = await mailedLink(rig, who.cookie);
    rig.tick({ minutes: 15, seconds: 1 });
    await expectDead(token);
  });

  it('is dead after a password change', async () => {
    const who = await newPerson(rig, 'changed');
    const token = await mailedLink(rig, who.cookie);
    const body = { currentPassword: PASSWORD, newPassword: NEW_PASSWORD };
    expect((await post(rig, 'password/change', body, who.cookie)).status).toBe(204);
    expect((await openLink(rig, token, NEW_PASSWORD)).status).toBe(400);
  });

  it('is refused when it is forged or of another kind', async () => {
    const who = await newPerson(rig, 'forged');
    const token = await mailedLink(rig, who.cookie);
    await expectDead(`${token.slice(0, -4)}AAAA`);
    const reset = issueResetToken(rig.instance.deps.keys.reset, {
      userId: who.id,
      passwordHash: null,
      restored: NEVER_RESTORED,
      now: rig.now(),
    });
    await expectDead(reset);
  });

  it('stays dead when it is the second link, also after a clear', async () => {
    const who = await newPerson(rig, 'two-links');
    const first = await mailedLink(rig, who.cookie);
    rig.tick({ seconds: 61 });
    const second = await mailedLink(rig, who.cookie);
    const cookie = cookieOf(await openLink(rig, first));
    await finish(rig, cookie, await begin(rig, cookie));
    await expectDead(second);
    await rig.rows(sql`select second_factor_clear(${who.id})`);
    await expectDead(second);
  });
});

describe('the first password of an account (AUTH-06)', () => {
  it('opens a session that can go on to the setup', async () => {
    const id = await createTestUser(rig.db, 'newcomer');
    await rig.rows(sql`update users set password_hash = null where id = ${id}`);
    const token = issueResetToken(rig.instance.deps.keys.reset, {
      userId: id,
      passwordHash: null,
      restored: NEVER_RESTORED,
      now: rig.now(),
    });
    const response = await post(rig, 'password', { token, password: NEW_PASSWORD });
    expect(await response.json()).toEqual({ setup: true });
    const cookie = cookieOf(response);
    expect(await finish(rig, cookie, await begin(rig, cookie))).toHaveLength(10);
    const [event] = await rig.rows(sql<{ detail: unknown }>`
      select detail from security_events where user_id = ${id} and kind = 'user.password_reset'`);
    expect(event?.detail).toEqual({ first: true, way: 'link' });
  });

  it('is no way in for an account that had one', async () => {
    const who = await newPerson(rig, 'returning');
    const [user] = await rig.rows(sql<{ hash: string }>`
      select password_hash as hash from users where id = ${who.id}`);
    const token = issueResetToken(rig.instance.deps.keys.reset, {
      userId: who.id,
      passwordHash: user?.hash ?? null,
      restored: NEVER_RESTORED,
      now: rig.now(),
    });
    const response = await post(rig, 'password', { token, password: NEW_PASSWORD });
    expect(await response.json()).toEqual({ setup: false });
    expect(response.headers.getSetCookie()).toEqual([]);
  });
});

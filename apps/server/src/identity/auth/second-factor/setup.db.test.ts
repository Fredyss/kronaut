import type { TenantDb } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  BASE,
  errorOf,
  loginAs,
  PASSWORD,
  provisionTestWorkspace,
} from '../../../base/http/testing.ts';
import { installJobQueue } from '../../../infrastructure/jobs/job-queue.ts';
import { whileHeld } from '../../../testing/lock-wait.ts';
import { addTestPasskey } from '../passkeys/testing.ts';
import { oneProofAtATime } from '../proof.ts';
import {
  begin,
  codeFor,
  cookieOf,
  eventsOf,
  finish,
  mailedLink,
  me,
  newPerson,
  noticesOf,
  openLink,
  post,
  type SetupRig,
  setupRig,
  signIn,
  whileLineIsFull,
  withFactor,
} from './testing/setup-rig.ts';
import { codeCounts } from './testing.ts';

const WRONG = 'not the right password';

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

async function withRight(label: string) {
  const who = await newPerson(rig, label);
  const cookie = cookieOf(await openLink(rig, await mailedLink(rig, who.cookie)));
  return { ...who, first: who.cookie, cookie };
}

async function sessionOf(id: string) {
  return await rig.rows(sql<{ opened_with: string; right: boolean; fresh: boolean }>`
    select opened_with, enrol_until is not null as right,
           reauthenticated_at > '2000-01-01' as fresh
      from sessions where user_id = ${id}`);
}

async function expectConfirm(
  cookie: string,
  body: { readonly setup: string; readonly code: string },
  code: 'incorrect' | 'setup_expired',
): Promise<void> {
  const response = await post(rig, 'totp/confirm', body, cookie);
  expect(response.status).toBe(422);
  expect((await errorOf(response)).details).toEqual([{ path: 'body.code', code }]);
}

function wrongCodes(id: string) {
  return rig.rows(sql`
    update users set totp_failures = 100, recovery_failures = 100,
                     totp_off_at = now(), recovery_off_at = now()
     where id = ${id}`);
}

const CLEAN = { totp_failures: 0, recovery_failures: 0, totp_off: false, recovery_off: false };

describe('setting up the first authenticator app (AUTH-06)', () => {
  it('stores it, ends the other sessions and mails the person once', async () => {
    const who = await withRight('first');
    const started = await begin(rig, who.cookie);
    expect(started.secret).toMatch(/^[A-Z2-7]{32}$/);
    expect(started.uri).toBe(
      `otpauth://totp/Kronaut%20(kronaut.example.test):first%40example.test?secret=${started.secret}&issuer=Kronaut%20(kronaut.example.test)&algorithm=SHA1&digits=6&period=30`,
    );
    expect(await me(rig, who.cookie)).toMatchObject({ totp: 'none' });
    const codes = await finish(rig, who.cookie, started);
    expect(new Set(codes).size).toBe(10);
    for (const code of codes)
      expect(code).toMatch(/^([0-9A-HJKMNP-TV-Z]{4}-){3}[0-9A-HJKMNP-TV-Z]{4}$/);
    expect(await sessionOf(who.id)).toEqual([{ opened_with: 'totp', right: false, fresh: true }]);
    expect(await me(rig, who.first)).toBeNull();
    expect(await me(rig, who.cookie)).toMatchObject({
      totp: 'on',
      recoveryCodesLeft: 10,
      setupUntil: null,
    });
    expect(await noticesOf(rig, who.id)).toEqual(['second_factor_added']);
    expect(await eventsOf(rig, who.id)).toContain('user.second_factor_added');
    expect(await codeCounts(rig.root, who.id)).toEqual(CLEAN);
  });

  it('makes codes that sign in, and refuses the one that confirmed the setup', async () => {
    const who = await withRight('usable');
    const started = await begin(rig, who.cookie);
    const codes = await finish(rig, who.cookie, started);
    const totp = (steps: number) => ({
      method: 'totp',
      code: codeFor(rig, started.secret, steps),
    });
    expect((await signIn(rig, 'usable', totp(0))).status).toBe(422);
    expect((await signIn(rig, 'usable', totp(1))).status).toBe(200);
    const recovery = { method: 'recovery_code', code: codes[3] ?? '' };
    expect((await signIn(rig, 'usable', recovery)).status).toBe(200);
    expect((await signIn(rig, 'usable', recovery)).status).toBe(422);
    expect(await me(rig, who.cookie)).toMatchObject({ recoveryCodesLeft: 9 });
  });

  it('refuses a wrong code without counting it, and takes the right one after it', async () => {
    const who = await withRight('typo');
    const started = await begin(rig, who.cookie);
    const { setup } = started;
    await expectConfirm(who.cookie, { setup, code: codeFor(rig, started.secret, 5) }, 'incorrect');
    expect(await codeCounts(rig.root, who.id)).toEqual(CLEAN);
    expect(await me(rig, who.cookie)).toMatchObject({ totp: 'none' });
    expect(await finish(rig, who.cookie, started)).toHaveLength(10);
  });

  it('expires after 10 minutes', async () => {
    const who = await withRight('slow');
    const { setup, secret } = await begin(rig, who.cookie);
    rig.tick({ minutes: 10, seconds: 1 });
    await expectConfirm(who.cookie, { setup, code: codeFor(rig, secret) }, 'setup_expired');
  });

  it('expires with the right that it was started on', async () => {
    const who = await withRight('last-minute');
    rig.tick({ minutes: 12 });
    const { setup, secret } = await begin(rig, who.cookie);
    rig.tick({ minutes: 4 });
    await expectConfirm(who.cookie, { setup, code: codeFor(rig, secret) }, 'setup_expired');
  });

  it('is bound to its session, its secret and its signature', async () => {
    const who = await withRight('bound');
    const other = await withRight('stranger');
    const mine = await begin(rig, who.cookie);
    const theirs = await begin(rig, other.cookie);
    const code = codeFor(rig, theirs.secret);
    await expectConfirm(who.cookie, { setup: theirs.setup, code }, 'setup_expired');
    const mixed = `${mine.setup.split('.')[0]}.${theirs.setup.split('.')[1]}`;
    await expectConfirm(who.cookie, { setup: mixed, code }, 'setup_expired');
    await expectConfirm(who.cookie, { setup: 'nonsense', code }, 'setup_expired');
    const again = cookieOf(await openLink(rig, await laterLink(who.first)));
    const own = { setup: mine.setup, code: codeFor(rig, mine.secret) };
    await expectConfirm(again, own, 'setup_expired');
  });

  it('is stored once when it is confirmed twice at once', async () => {
    const who = await withRight('twice');
    const { setup, secret } = await begin(rig, who.cookie);
    const body = { setup, code: codeFor(rig, secret) };
    const answers = await Promise.all([
      post(rig, 'totp/confirm', body, who.cookie),
      post(rig, 'totp/confirm', body, who.cookie),
    ]);
    expect(answers.map(({ status }) => status).sort()).toEqual([200, 401]);
  });

  it.each(['set up', 'removed'])('leaves a copied cookie dead once it is %s', async (change) => {
    const who =
      change === 'removed' ? await withFactor(rig, 'copied-off') : await withRight('copied');
    const copy = rig.current(who.cookie);
    if ('secret' in who) {
      const proof = { password: PASSWORD, code: codeFor(rig, who.secret) };
      expect((await post(rig, 'totp/remove', proof, copy)).status).toBe(204);
    } else {
      await finish(rig, copy, await begin(rig, copy));
    }
    const headers = { cookie: copy };
    const refused = await rig.instance.app.request(`${BASE}/v1/me`, { headers });
    expect(refused.status).toBe(401);
    expect(await me(rig, copy)).not.toBeNull();
  });

  it('dies with a password change', async () => {
    const who = await withRight('new-password');
    const { setup, secret } = await begin(rig, who.cookie);
    const change = { currentPassword: PASSWORD, newPassword: 'a brand new passphrase' };
    expect((await post(rig, 'password/change', change, who.cookie)).status).toBe(204);
    await expectConfirm(who.cookie, { setup, code: codeFor(rig, secret) }, 'setup_expired');
  });

  it('dies with the account state it was started on, even in the same session', async () => {
    const who = await withRight('state');
    const { setup, secret } = await begin(rig, who.cookie);
    await rig.rows(sql`
      insert into security_events (user_id, kind) values (${who.id}, 'user.second_factor_removed')`);
    await expectConfirm(who.cookie, { setup, code: codeFor(rig, secret) }, 'setup_expired');
  });

  it('starts with a clean count of both kinds', async () => {
    const who = await withRight('counted');
    await wrongCodes(who.id);
    await finish(rig, who.cookie, await begin(rig, who.cookie));
    expect(await codeCounts(rig.root, who.id)).toEqual(CLEAN);
  });
});

async function laterLink(cookie: string): Promise<string> {
  rig.tick({ seconds: 61 });
  return await mailedLink(rig, cookie);
}

describe('replacing the authenticator app (AUTH-06)', () => {
  it('needs the password and a current code', async () => {
    const who = await withFactor(rig, 'swap');
    const { cookie: other } = await signedIn(who.label, who.secret);
    rig.tick({ seconds: 60 });
    expect((await post(rig, 'totp/start', {}, who.cookie)).status).toBe(422);
    const proof = { password: PASSWORD, code: codeFor(rig, who.secret) };
    const started = await begin(rig, who.cookie, proof);
    const codes = await finish(rig, who.cookie, started);
    expect(await sessionOf(who.id)).toEqual([{ opened_with: 'totp', right: false, fresh: true }]);
    expect(await me(rig, other)).toBeNull();
    expect(await noticesOf(rig, who.id)).toEqual(['second_factor_added', 'second_factor_replaced']);
    rig.tick({ seconds: 60 });
    const old = { method: 'totp', code: codeFor(rig, who.secret) };
    expect((await signIn(rig, who.label, old)).status).toBe(422);
    const oldRecovery = { method: 'recovery_code', code: who.codes[0] ?? '' };
    expect((await signIn(rig, who.label, oldRecovery)).status).toBe(422);
    const recovery = { method: 'recovery_code', code: codes[0] ?? '' };
    expect((await signIn(rig, who.label, recovery)).status).toBe(200);
  });

  it('works on a recovery code for 15 minutes, once, and leaves that session unproven', async () => {
    const who = await withFactor(rig, 'lost-phone');
    await wrongCodes(who.id);
    await rig.rows(sql`update users set recovery_off_at = null where id = ${who.id}`);
    const recovery = { method: 'recovery_code', code: who.codes[0] ?? '' };
    const cookie = cookieOf(await signIn(rig, who.label, recovery));
    expect((await me(rig, cookie))?.setupUntil).not.toBeNull();
    const started = await begin(rig, cookie);
    await finish(rig, cookie, started);
    expect(await sessionOf(who.id)).toEqual([
      { opened_with: 'recovery_code', right: false, fresh: false },
    ]);
    expect(await codeCounts(rig.root, who.id)).toEqual(CLEAN);
    const again = await post(rig, 'totp/start', {}, cookie);
    expect((await errorOf(again)).details).toEqual([{ path: 'body', code: 'proof_needed' }]);
  });

  it('is refused on a recovery code after 15 minutes', async () => {
    const who = await withFactor(rig, 'lost-late');
    const recovery = { method: 'recovery_code', code: who.codes[0] ?? '' };
    const cookie = cookieOf(await signIn(rig, who.label, recovery));
    const { setup, secret } = await begin(rig, cookie);
    rig.tick({ minutes: 15 });
    expect((await post(rig, 'totp/start', {}, cookie)).status).toBe(422);
    await expectConfirm(cookie, { setup, code: codeFor(rig, secret) }, 'setup_expired');
  });

  it('lets a setup that was proven with a code finish after the right is over', async () => {
    const who = await withFactor(rig, 'proven');
    const recovery = { method: 'recovery_code', code: who.codes[0] ?? '' };
    const cookie = cookieOf(await signIn(rig, who.label, recovery));
    rig.tick({ minutes: 14 });
    const proof = { password: PASSWORD, code: codeFor(rig, who.secret) };
    const started = await begin(rig, cookie, proof);
    rig.tick({ minutes: 2 });
    await finish(rig, cookie, started);
    expect(await sessionOf(who.id)).toEqual([{ opened_with: 'totp', right: false, fresh: true }]);
  });

  it('kills an older setup and an older challenge', async () => {
    const who = await withFactor(rig, 'overtaken');
    const login = { email: 'overtaken@example.test', password: PASSWORD };
    const { challenge } = (await (await post(rig, 'login', login)).json()) as { challenge: string };
    const proof = () => ({ password: PASSWORD, code: codeFor(rig, who.secret) });
    const older = await begin(rig, who.cookie, proof());
    rig.tick({ seconds: 60 });
    const newer = await begin(rig, who.cookie, proof());
    await finish(rig, who.cookie, newer);
    const body = { setup: older.setup, code: codeFor(rig, older.secret) };
    await expectConfirm(who.cookie, body, 'setup_expired');
    rig.tick({ seconds: 60 });
    const typed = { challenge, method: 'totp', code: codeFor(rig, newer.secret) };
    expect((await post(rig, 'login/code', typed)).status).toBe(401);
  });
});

async function signedIn(label: string, secret: string) {
  const response = await signIn(rig, label, { method: 'totp', code: codeFor(rig, secret) });
  expect(response.status).toBe(200);
  return { cookie: cookieOf(response) };
}

describe('removing the authenticator app (AUTH-06)', () => {
  it('goes back to the password alone, ends the other sessions and mails the person', async () => {
    const who = await withFactor(rig, 'remover');
    const { cookie: other } = await signedIn(who.label, who.secret);
    rig.tick({ seconds: 60 });
    const proof = { password: PASSWORD, code: codeFor(rig, who.secret) };
    expect((await post(rig, 'totp/remove', proof, who.cookie)).status).toBe(204);
    expect(await me(rig, other)).toBeNull();
    expect(await me(rig, who.cookie)).toEqual({
      ...{ state: 'none', totp: 'none', passkeys: { counting: 0, stale: 0 } },
      ...{ recoveryCodesLeft: 0, needed: false, setupUntil: null },
    });
    expect(await noticesOf(rig, who.id)).toEqual(['second_factor_added', 'second_factor_removed']);
    expect(await eventsOf(rig, who.id)).toContain('user.second_factor_removed');
    expect((await post(rig, 'totp/start', {}, who.cookie)).status).toBe(403);
    expect((await loginAs(rig.instance.app, who.label)).cookie).not.toBe('');
    expect((await post(rig, 'totp/remove', proof, who.cookie)).status).toBe(409);
  });

  it('kills a replacement that was started before', async () => {
    const who = await withFactor(rig, 'removed-first');
    const proof = () => ({ password: PASSWORD, code: codeFor(rig, who.secret) });
    const older = await begin(rig, who.cookie, proof());
    rig.tick({ seconds: 60 });
    expect((await post(rig, 'totp/remove', proof(), who.cookie)).status).toBe(204);
    const body = { setup: older.setup, code: codeFor(rig, older.secret) };
    await expectConfirm(who.cookie, body, 'setup_expired');
  });

  it('is refused for a person who must have one', async () => {
    const who = await withFactor(rig, 'keeper');
    const workspaceId = await provisionTestWorkspace(rig.db, who.id, 'keeper-agency');
    expect(await me(rig, who.cookie)).toMatchObject({ needed: true });
    const proof = { password: PASSWORD, code: codeFor(rig, who.secret) };
    const refused = await post(rig, 'totp/remove', proof, who.cookie);
    expect(refused.status).toBe(422);
    expect((await errorOf(refused)).details).toEqual([
      { path: 'body', code: 'second_factor_needed' },
    ]);
    await rig.db.withTenant(workspaceId, { kind: 'cli' }, (trx) =>
      sql`update workspaces set deletion_requested_at = now()`.execute(trx),
    );
    rig.tick({ seconds: 60 });
    const later = { password: PASSWORD, code: codeFor(rig, who.secret) };
    expect((await post(rig, 'totp/remove', later, who.cookie)).status, 'closed').toBe(422);
    const kept = { totp: 'on', recoveryCodesLeft: 10, needed: true };
    expect(await me(rig, who.cookie)).toMatchObject(kept);
  });

  it('is refused for an instance admin without a workspace', async () => {
    const who = await withFactor(rig, 'instance-admin');
    const proof = { password: PASSWORD, code: codeFor(rig, who.secret) };
    expect((await post(rig, 'totp/remove', proof, who.cookie)).status).toBe(422);
  });

  it('leaves a re-added app with a clean count', async () => {
    const who = await withFactor(rig, 're-added');
    const proof = { password: PASSWORD, code: codeFor(rig, who.secret) };
    expect((await post(rig, 'totp/remove', proof, who.cookie)).status).toBe(204);
    await wrongCodes(who.id);
    const cookie = cookieOf(await openLink(rig, await laterLink(who.cookie)));
    await finish(rig, cookie, await begin(rig, cookie));
    expect(await codeCounts(rig.root, who.id)).toEqual(CLEAN);
  });
});

describe('making new recovery codes (AUTH-06)', () => {
  it('replaces the old ones after 100 wrong ones and ends no session', async () => {
    const who = await withFactor(rig, 'renewer');
    const { cookie: other } = await signedIn(who.label, who.secret);
    rig.tick({ seconds: 60 });
    await rig.rows(sql`
      update users set recovery_failures = 100, recovery_off_at = now() where id = ${who.id}`);
    const proof = { password: PASSWORD, code: codeFor(rig, who.secret) };
    const response = await post(rig, 'recovery-codes', proof, who.cookie);
    const { recoveryCodes } = (await response.json()) as { recoveryCodes: string[] };
    expect(recoveryCodes).toHaveLength(10);
    expect(await me(rig, other)).toMatchObject({ recoveryCodesLeft: 10 });
    expect(await noticesOf(rig, who.id)).toContain('recovery_codes_renewed');
    expect(await eventsOf(rig, who.id)).toContain('user.recovery_codes_renewed');
    const typed = (code = '') => ({ method: 'recovery_code', code });
    expect((await signIn(rig, who.label, typed(who.codes[0]))).status).toBe(422);
    expect((await signIn(rig, who.label, typed(recoveryCodes[0]))).status).toBe(200);
  });

  it('does not take a recovery code for the current one', async () => {
    const who = await withFactor(rig, 'mixed-up');
    const proof = { password: PASSWORD, code: who.codes[0] ?? '' };
    expect((await post(rig, 'recovery-codes', proof, who.cookie)).status).toBe(422);
    expect(await me(rig, who.cookie)).toMatchObject({ recoveryCodesLeft: 10 });
  });
});

describe('wrong passwords and codes on the factor routes (AUTH-06)', () => {
  it('end the session at the fifth, counted together with the other routes', async () => {
    const who = await withFactor(rig, 'guesser');
    const wrong = { password: WRONG, code: '000000' };
    expect((await post(rig, 'totp/start', wrong, who.cookie)).status).toBe(422);
    expect((await post(rig, 'totp/remove', wrong, who.cookie)).status).toBe(422);
    expect((await post(rig, 'recovery-codes', wrong, who.cookie)).status).toBe(422);
    expect((await post(rig, 'reauthenticate', wrong, who.cookie)).status).toBe(401);
    expect(await me(rig, who.cookie)).not.toBeNull();
    const last = await post(rig, 'totp/remove', wrong, who.cookie);
    expect(last.status).toBe(401);
    expect(await me(rig, who.cookie)).toBeNull();
  });

  it.each(['totp/start', 'totp/remove', 'recovery-codes'])(
    'wait in the one line of password checks: %s',
    async (path) => {
      const who = await withFactor(rig, `line-${path.replace('/', '-')}`);
      let release = () => {};
      const held = new Promise<void>((resolve) => {
        release = resolve;
      });
      const line = Array.from({ length: 5 }, () => oneProofAtATime(who.id, () => held));
      const wrong = { password: WRONG, code: '000000' };
      const refused = post(rig, path, wrong, who.cookie);
      setTimeout(release, 1_000);
      await Promise.all(line);
      expect((await refused).status).toBe(429);
      expect((await post(rig, path, wrong, who.cookie)).status).toBe(422);
    },
  );
});

describe('requests that check no password (AUTH-06)', () => {
  it.each([
    ['totp/start', 403],
    ['totp/remove', 409],
    ['recovery-codes', 409],
  ])('take no place in the line of proofs without a second factor: %s', async (path, status) => {
    const who = await newPerson(rig, `no-line-${path.replace('/', '-')}`);
    const send = () => post(rig, path, { password: WRONG }, who.cookie);
    expect((await whileLineIsFull(who.id, send)).status).toBe(status);
  });

  it('take none for removing an app where only a passkey is the second factor', async () => {
    const who = await newPerson(rig, 'no-line-passkey');
    await addTestPasskey(rig.root, who.id);
    const send = () => post(rig, 'totp/remove', { password: WRONG }, who.cookie);
    expect((await whileLineIsFull(who.id, send)).status).toBe(409);
  });

  it.each(['totp/remove', 'recovery-codes'])(
    'are judged again once they hold the account: %s',
    async (path) => {
      const who = await withFactor(rig, `gone-${path.replace('/', '-')}`);
      const before = await eventsOf(rig, who.id);
      const removeApp = (trx: TenantDb) =>
        trx
          .updateTable('users')
          .set({ totp_secret_ciphertext: null, totp_nonce: null })
          .set({ totp_wrapped_dek: null, totp_kek_version: null })
          .where('id', '=', who.id)
          .execute();
      const send = () => post(rig, path, { password: PASSWORD }, who.cookie);
      expect((await whileHeld(rig.root, removeApp, send)).status).toBe(409);
      expect(await eventsOf(rig, who.id)).toEqual(before);
    },
  );
});

describe('what the server writes down about a setup (SEC-01)', () => {
  it('has no link, secret, setup or recovery code in it', async () => {
    const who = await newPerson(rig, 'canary');
    const token = await mailedLink(rig, who.cookie);
    const cookie = cookieOf(await openLink(rig, token));
    const started = await begin(rig, cookie);
    const codes = await finish(rig, cookie, started);
    const jobs = await rig.rows(sql`select payload from graphile_worker._private_jobs`);
    const events = await rig.rows(sql`select detail from security_events`);
    const written = `${rig.lines.join('\n')}${JSON.stringify([jobs, events])}`;
    expect(written).toContain(who.id);
    for (const canary of [token, started.secret, started.setup, ...codes]) {
      expect(written).not.toContain(canary);
    }
  });
});

import { randomBytes } from 'node:crypto';
import type { TenantDb } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { BASE, errorOf, PASSWORD } from '../../../base/http/testing.ts';
import { installJobQueue } from '../../../infrastructure/jobs/job-queue.ts';
import {
  answerWith,
  makeTestPasskey,
  type Tweaks,
} from '../../../infrastructure/passkeys/testing.ts';
import { whileHeld } from '../../../testing/lock-wait.ts';
import { verifyPassword } from '../password.ts';
import { oneProofAtATime } from '../proof.ts';
import { REAUTH_MAX_FAILURES } from '../reauth.ts';
import {
  codeFor,
  cookieOf,
  me,
  newPerson,
  post,
  type SetupRig,
  setupRig,
  signIn,
  withFactor,
} from '../second-factor/testing/setup-rig.ts';
import { codeCounts } from '../second-factor/testing.ts';
import { addTestPasskey, type Owned, ownAnswer, passkeysOf, SITE } from './testing.ts';

const NEW_PASSWORD = 'a brand new passphrase';
const OTHER_HOST = 'old.example.test';
const ROUTES = [
  { path: 'reauthenticate', more: {}, done: 200, wrong: 401 },
  { path: 'password/change', more: { newPassword: NEW_PASSWORD }, done: 204, wrong: 422 },
  { path: 'totp/start', more: {}, done: 200, wrong: 422 },
  { path: 'totp/remove', more: {}, done: 204, wrong: 422 },
  { path: 'recovery-codes', more: {}, done: 200, wrong: 422 },
] as const;

interface Holder {
  readonly id: string;
  readonly cookie: string;
  readonly passkey: Owned;
}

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

async function withApp() {
  const who = await withFactor(rig, `proven-${++people}`);
  return { ...who, passkey: await addTestPasskey(rig.root, who.id) };
}

async function withoutApp(): Promise<Holder & { readonly label: string }> {
  const who = await newPerson(rig, `proven-${++people}`);
  return { ...who, passkey: await addTestPasskey(rig.root, who.id) };
}

async function challenge(cookie: string): Promise<string> {
  const response = await post(rig, 'passkey-proof/options', undefined, cookie);
  expect(response.status).toBe(200);
  return ((await response.json()) as { options: { challenge: string } }).options.challenge;
}

async function answerOf({ cookie, passkey }: Holder, tweaks: Tweaks = {}) {
  return ownAnswer(passkey, await challenge(cookie), tweaks);
}

function confirm({ cookie }: Pick<Holder, 'cookie'>, passkey: unknown): Promise<Response> {
  return post(rig, 'reauthenticate', { passkey }, cookie);
}

async function expectRefused(response: Response): Promise<void> {
  expect(response.status).toBe(422);
  const { details } = await errorOf(response);
  expect(details).toEqual([{ path: 'body.passkey', code: 'passkey_refused' }]);
}

function eventsOf(userId: string, kind: string) {
  return rig.rows(sql<{ detail: Record<string, string> }>`
    select detail from security_events where user_id = ${userId} and kind = ${kind} order by id`);
}

async function expectNothingUsed({ id }: Holder): Promise<void> {
  expect(await eventsOf(id, 'auth.passkey_used')).toEqual([]);
  expect(await eventsOf(id, 'auth.reauth_failed')).toEqual([]);
  expect((await passkeysOf(rig.root, id))[0]).toMatchObject({ last_used_at: null });
}

async function whileLineIsFull(userId: string, request: () => Promise<Response>) {
  let release = () => {};
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  const line = Array.from({ length: 5 }, () => oneProofAtATime(userId, () => held));
  try {
    return await request();
  } finally {
    release();
    await Promise.all(line);
  }
}

function holdAccount(id: string) {
  return (trx: TenantDb) =>
    trx.selectFrom('users').select('id').where('id', '=', id).forUpdate().execute();
}

describe('asking for a passkey as proof (AUTH-07)', () => {
  it('lists the passkeys of the person that count, and no other', async () => {
    const who = await withoutApp();
    await addTestPasskey(rig.root, who.id, { rpId: OTHER_HOST });
    await withoutApp();
    await rig.rows(sql`
      update user_passkeys set transports = '{internal,telepathy,hybrid}' where id = ${who.passkey.id}`);
    const response = await post(rig, 'passkey-proof/options', undefined, who.cookie);
    expect(await response.json()).toEqual({
      options: {
        challenge: expect.stringMatching(/^[\w-]{75}$/),
        ...{ rpId: SITE.rpId, timeout: 300_000, userVerification: 'required' },
        allowCredentials: [
          {
            type: 'public-key',
            id: who.passkey.credentialId.toString('base64url'),
            transports: ['internal', 'hybrid'],
          },
        ],
      },
    });
  });

  it('answers 409 without one that counts, and 401 without a session', async () => {
    const who = await newPerson(rig, `proven-${++people}`);
    expect((await post(rig, 'passkey-proof/options', undefined, who.cookie)).status).toBe(409);
    await addTestPasskey(rig.root, who.id, { rpId: OTHER_HOST });
    expect((await post(rig, 'passkey-proof/options', undefined, who.cookie)).status).toBe(409);
    expect((await post(rig, 'passkey-proof/options')).status).toBe(401);
  });
});

describe.each(ROUTES)('a passkey as proof at $path (AUTH-07)', ({ path, more, done, wrong }) => {
  it('is enough alone, and only once', async () => {
    const who = await withApp();
    const [session] = await rig.rows(sql<{ id: string }>`
      select id from sessions where user_id = ${who.id}`);
    const answer = await answerOf(who, { counter: 3 });
    const response = await post(rig, path, { ...more, passkey: answer }, who.cookie);
    expect(response.status).toBe(done);
    expect(await eventsOf(who.id, 'auth.passkey_used')).toEqual([
      { detail: { session: session?.id, challenge: expect.stringMatching(/^[0-9a-f]{32}$/) } },
    ]);
    expect(await passkeysOf(rig.root, who.id)).toEqual([
      { id: who.passkey.id, sign_count: '3', backed_up: true, last_used_at: expect.any(Date) },
    ]);
    const again = await post(
      rig,
      path,
      {
        ...more,
        ...(path === 'password/change' ? { newPassword: PASSWORD } : {}),
        passkey: answer,
      },
      who.cookie,
    );
    await expectRefused(again);
    expect(await eventsOf(who.id, 'auth.passkey_used')).toHaveLength(1);
  });

  it('changes nothing when it is refused, and never counts as a failure', async () => {
    const who = await withApp();
    for (let sent = 0; sent <= REAUTH_MAX_FAILURES; sent++) {
      const answer = await answerOf(who);
      const signature = randomBytes(70).toString('base64url');
      const body = { ...answer, response: { ...answer.response, signature } };
      await expectRefused(await post(rig, path, { ...more, passkey: body }, who.cookie));
    }
    await expectNothingUsed(who);
    expect(await me(rig, who.cookie)).toMatchObject({ totp: 'on', recoveryCodesLeft: 10 });
  });

  it('takes no place in the line of proofs when it is refused', async () => {
    const who = await withApp();
    const passkey = await answerOf(who, { verified: false });
    const send = (body: object) => post(rig, path, { ...more, ...body }, who.cookie);
    await expectRefused(await whileLineIsFull(who.id, () => send({ passkey })));
    const right = await answerOf(who);
    expect((await whileLineIsFull(who.id, () => send({ passkey: right }))).status).toBe(429);
    expect((await send({ passkey: right })).status).toBe(done);
  });

  it('is refused when its challenge expires while it waits for the account', async () => {
    const who = await withApp();
    const answer = await answerOf(who);
    const response = await whileHeld(
      rig.root,
      holdAccount(who.id),
      () => post(rig, path, { ...more, passkey: answer }, who.cookie),
      () => rig.tick({ minutes: 5 }),
    );
    await expectRefused(response);
    await expectNothingUsed(who);
  });

  it('comes alone, or not at all', async () => {
    const who = await withApp();
    const typed = path === 'password/change' ? 'currentPassword' : 'password';
    const body = { ...more, passkey: await answerOf(who), [typed]: PASSWORD };
    const response = await post(rig, path, body, who.cookie);
    expect(response.status).toBe(400);
    expect(await errorOf(response)).toMatchObject({ code: 'invalid_request' });
    await expectNothingUsed(who);
  });

  it('leaves a right password without a code wrong, and counted', async () => {
    const who = await withApp();
    const typed = path === 'password/change' ? 'currentPassword' : 'password';
    const response = await post(rig, path, { ...more, [typed]: PASSWORD }, who.cookie);
    expect(response.status).toBe(wrong);
    expect(await eventsOf(who.id, 'auth.reauth_failed')).toHaveLength(1);
    expect(await codeCounts(rig.root, who.id)).toMatchObject({ totp_failures: 0 });
  });
});

describe('a passkey that confirms nothing (AUTH-07)', () => {
  it('answers another session, or a sign-in; and the other way round', async () => {
    const who = await withoutApp();
    const login = await rig.instance.app.request(`${BASE}/v1/auth/login/passkey/options`, {
      method: 'POST',
    });
    const { options } = (await login.json()) as { options: { challenge: string } };
    await expectRefused(await confirm(who, ownAnswer(who.passkey, options.challenge)));

    const here = await answerOf(who);
    const opened = await rig.instance.app.request(`${BASE}/v1/auth/login/passkey`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin: BASE },
      body: JSON.stringify({ passkey: here }),
    });
    expect(opened.status).toBe(401);

    const fresh = await rig.instance.app.request(`${BASE}/v1/auth/login/passkey/options`, {
      method: 'POST',
    });
    const asked = (await fresh.json()) as { options: { challenge: string } };
    const second = await rig.instance.app.request(`${BASE}/v1/auth/login/passkey`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin: BASE },
      body: JSON.stringify({ passkey: ownAnswer(who.passkey, asked.options.challenge) }),
    });
    expect(second.status).toBe(200);
    await expectRefused(await confirm({ cookie: cookieOf(second) }, here));
    expect((await confirm(who, here)).status).toBe(200);
  });

  it('belongs to another person, or was made for another host', async () => {
    const who = await withoutApp();
    const other = await withoutApp();
    const used = await challenge(who.cookie);
    await expectRefused(await confirm(who, ownAnswer(other.passkey, used)));
    const asWho = { site: SITE, challenge: used, userHandle: null };
    await expectRefused(await confirm(who, answerWith(other.passkey, asWho)));
    const stale = await addTestPasskey(rig.root, who.id, { rpId: OTHER_HOST, event: false });
    await expectRefused(await confirm(who, ownAnswer(stale, used)));
    await expectNothingUsed(who);
  });

  it('names another person, but may name none', async () => {
    const who = await withoutApp();
    const asked = { site: SITE, challenge: await challenge(who.cookie) };
    const wrong = answerWith(who.passkey, { ...asked, userHandle: randomBytes(16) });
    await expectRefused(await confirm(who, wrong));
    const none = answerWith(who.passkey, { ...asked, userHandle: null });
    expect((await confirm(who, none)).status).toBe(200);
  });

  it.each<[string, Tweaks]>([
    ['another origin', { clientData: { origin: 'https://evil.example.test' } }],
    ['another host', { rpId: 'evil.example.test' }],
    ['another type', { clientData: { type: 'webauthn.create' } }],
    ['a frame of another site', { clientData: { crossOrigin: true } }],
    ['no fingerprint, face or PIN', { verified: false }],
    ['another answer to whether it can sync', { synced: false, counter: 9 }],
  ])('carries %s', async (_what, tweaks) => {
    const who = await withoutApp();
    await expectRefused(await confirm(who, await answerOf(who, tweaks)));
    await expectNothingUsed(who);
  });

  it('is older than a password or factor change', async () => {
    const who = await withoutApp();
    const beforeFactor = await answerOf(who);
    await addTestPasskey(rig.root, who.id);
    await expectRefused(await confirm(who, beforeFactor));
    const beforePassword = await answerOf(who);
    await rig.rows(sql`update users set password_hash = 'other' where id = ${who.id}`);
    await expectRefused(await confirm(who, beforePassword));
    await expectNothingUsed(who);
  });

  it('counts too low, which is written down and ends nothing', async () => {
    const who = await newPerson(rig, `proven-${++people}`);
    const passkey = await addTestPasskey(rig.root, who.id, { synced: false, counter: 5 });
    await expectRefused(await confirm(who, await answerOf({ ...who, passkey }, { counter: 5 })));
    expect(await eventsOf(who.id, 'auth.passkey_counter')).toEqual([
      { detail: { passkey: passkey.id } },
    ]);
    await expectNothingUsed({ ...who, passkey });
    expect((await confirm(who, await answerOf({ ...who, passkey }, { counter: 6 }))).status).toBe(
      200,
    );
  });

  it.each([
    {
      what: 'is removed',
      change: (id: string) => (trx: TenantDb) =>
        trx.deleteFrom('user_passkeys').where('user_id', '=', id).execute(),
    },
    {
      what: 'gets another key',
      change: (id: string) => (trx: TenantDb) =>
        trx
          .updateTable('user_passkeys')
          .set({ public_key: makeTestPasskey().publicKey })
          .where('user_id', '=', id)
          .execute(),
    },
    {
      what: 'is joined by another factor',
      change: (id: string) => (trx: TenantDb) =>
        trx
          .insertInto('security_events')
          .values({ user_id: id, kind: 'user.second_factor_added' })
          .execute(),
    },
  ])('$what while it waits for the account', async ({ change }) => {
    const who = await withoutApp();
    const answer = await answerOf(who);
    const response = await whileHeld(
      rig.root,
      async (trx) => {
        await holdAccount(who.id)(trx);
        await change(who.id)(trx);
      },
      () => confirm(who, answer),
    );
    await expectRefused(response);
    expect(await eventsOf(who.id, 'auth.passkey_used')).toEqual([]);
  });

  it('comes twice at once: one of them confirms', async () => {
    const who = await withoutApp();
    const answer = await answerOf(who);
    const both = await Promise.all([confirm(who, answer), confirm(who, answer)]);
    expect(both.map(({ status }) => status).sort()).toEqual([200, 422]);
    expect(await eventsOf(who.id, 'auth.passkey_used')).toHaveLength(1);
  });
});

describe('what a passkey confirms (AUTH-07)', () => {
  it('moves the time of the last confirmation, also after a recovery code', async () => {
    const who = await withApp();
    const code = who.codes[0] ?? '';
    const cookie = cookieOf(await signIn(rig, who.label, { method: 'recovery_code', code }));
    const response = await confirm({ cookie }, await answerOf({ ...who, cookie }));
    expect(response.status).toBe(200);
    const { reauthenticatedAt } = (await response.json()) as { reauthenticatedAt: string };
    expect(rig.now().epochMilliseconds - Date.parse(reauthenticatedAt)).toBeLessThan(10_000);
    expect(await eventsOf(who.id, 'auth.reauthenticated')).toEqual([
      { detail: { method: 'passkey' } },
    ]);
  });

  it('sets a new password for someone who forgot the old one', async () => {
    const who = await withoutApp();
    const body = { newPassword: NEW_PASSWORD, passkey: await answerOf(who) };
    expect((await post(rig, 'password/change', body, who.cookie)).status).toBe(204);
    const [row] = await rig.rows(sql<{ password_hash: string }>`
      select password_hash from users where id = ${who.id}`);
    expect(await verifyPassword(row?.password_hash ?? null, NEW_PASSWORD)).toBe(true);
    expect(await me(rig, who.cookie)).not.toBeNull();
  });

  it('says that a new password is the old one only after the passkey, and uses it up', async () => {
    const who = await withoutApp();
    const change = (passkey: unknown) =>
      post(rig, 'password/change', { newPassword: PASSWORD, passkey }, who.cookie);
    await expectRefused(await change(await answerOf(who, { verified: false })));
    const answer = await answerOf(who);
    const same = await change(answer);
    expect(same.status).toBe(422);
    expect((await errorOf(same)).details).toEqual([
      { path: 'body.newPassword', code: 'unchanged' },
    ]);
    expect(await eventsOf(who.id, 'auth.passkey_used')).toHaveLength(1);
    expect(await eventsOf(who.id, 'user.password_changed')).toEqual([]);
    await expectRefused(await change(answer));
  });

  it('removes no app that the person must have, and is used up all the same', async () => {
    const who = await withApp();
    await rig.rows(sql`
      update users set email = 'instance-admin@example.test',
             email_normalized = 'instance-admin@example.test'
       where id = ${who.id}`);
    const answer = await answerOf(who);
    const response = await post(rig, 'totp/remove', { passkey: answer }, who.cookie);
    expect((await errorOf(response)).details).toEqual([
      { path: 'body', code: 'second_factor_needed' },
    ]);
    await expectRefused(await post(rig, 'totp/remove', { passkey: answer }, who.cookie));
    expect(await me(rig, who.cookie)).toMatchObject({ totp: 'on' });
  });

  it('is asked for, not counted, when a setup starts without any proof', async () => {
    const who = await withoutApp();
    const response = await post(rig, 'totp/start', {}, who.cookie);
    expect(response.status).toBe(422);
    expect((await errorOf(response)).details).toEqual([{ path: 'body', code: 'proof_needed' }]);
    await expectNothingUsed(who);
  });

  it('is asked for also while the line of proofs is full', async () => {
    const who = await withoutApp();
    const start = () => post(rig, 'totp/start', {}, who.cookie);
    expect((await whileLineIsFull(who.id, start)).status).toBe(422);
  });

  it('starts a setup that then finishes as proven', async () => {
    const who = await withoutApp();
    const response = await post(rig, 'totp/start', { passkey: await answerOf(who) }, who.cookie);
    const { setup, secret } = (await response.json()) as { setup: string; secret: string };
    const done = await post(rig, 'totp/confirm', { setup, code: codeFor(rig, secret) }, who.cookie);
    expect(done.status).toBe(200);
  });
});

describe('SEC-01 what confirming with a passkey leaves behind (AUTH-07)', () => {
  it('writes no challenge and no answer to the log or the database', async () => {
    const who = await withoutApp();
    const right = await answerOf(who);
    const wrong = await answerOf(who, { verified: false });
    expect((await confirm(who, right)).status).toBe(200);
    await expectRefused(await confirm(who, wrong));
    const stored = await rig.rows(
      sql`select detail from security_events where user_id = ${who.id}`,
    );
    const seen = `${rig.lines.join('')}${JSON.stringify(stored)}`;
    expect(seen).toContain('passkey confirmation refused');
    for (const { response } of [right, wrong]) {
      const data = JSON.parse(Buffer.from(response.clientDataJSON, 'base64url').toString()) as {
        challenge: string;
      };
      const hex = Buffer.from(data.challenge, 'base64url').toString('hex');
      const { clientDataJSON, signature, authenticatorData } = response;
      for (const secret of [data.challenge, hex, clientDataJSON, signature, authenticatorData]) {
        expect(seen).not.toContain(secret);
      }
    }
  });
});

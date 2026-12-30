import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { BASE, errorOf, PASSWORD } from '../../../base/http/testing.ts';
import { installJobQueue } from '../../../infrastructure/jobs/job-queue.ts';
import {
  makeTestPasskey,
  registerWith,
  type TestPasskey,
  type Tweaks,
} from '../../../infrastructure/passkeys/testing.ts';
import { whileHeld } from '../../../testing/lock-wait.ts';
import { uuidBytes } from '../one-time-tokens/signed-token.ts';
import {
  begin,
  codeFor,
  cookieOf,
  eventsOf,
  me,
  newPerson,
  noticesOf,
  post,
  type SetupRig,
  setupRig,
  signIn,
  whileLineIsFull,
  withFactor,
  withRight,
} from '../second-factor/testing/setup-rig.ts';
import { codeCounts } from '../second-factor/testing.ts';
import { addTestPasskey, holdAccount, namesOf, ownAnswer, passkeysOf, SITE } from './testing.ts';

const OTHER_HOST = 'old.example.test';
const CODE = /^([0-9A-HJKMNP-TV-Z]{4}-){3}[0-9A-HJKMNP-TV-Z]{4}$/;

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

const label = () => `adds-${++people}`;

async function options(cookie: string, proof: object = {}) {
  const response = await post(rig, 'passkeys/options', proof, cookie);
  expect(response.status).toBe(200);
  return ((await response.json()) as { options: { challenge: string } }).options;
}

interface Sent {
  readonly challenge: string;
  readonly passkey?: TestPasskey;
  readonly name?: string;
  readonly tweaks?: Tweaks;
}

function add(
  cookie: string,
  { challenge, passkey = makeTestPasskey(), name = 'Phone', tweaks }: Sent,
): Promise<Response> {
  const answer = registerWith(passkey, { site: SITE, challenge }, tweaks);
  return post(rig, 'passkeys', { passkey: answer, name }, cookie);
}

async function added(response: Response) {
  expect(response.status).toBe(200);
  return (await response.json()) as { id: string; recoveryCodes: string[] | null };
}

async function expectRefused(response: Response, path: string, code: string, status = 422) {
  expect(response.status).toBe(status);
  expect((await errorOf(response)).details).toEqual([{ path, code }]);
}

const typed = (secret: string) => ({ password: PASSWORD, code: codeFor(rig, secret) });

async function onRecoveryCode(who: { readonly label: string; readonly codes: readonly string[] }) {
  const code = who.codes[0] ?? '';
  return cookieOf(await signIn(rig, who.label, { method: 'recovery_code', code }));
}

function sessionsOf(id: string) {
  return rig.rows(sql<{ opened_with: string; right: boolean }>`
    select opened_with, enrol_until is not null as right from sessions
     where user_id = ${id} order by id`);
}

function details(id: string) {
  return rig.rows(sql<{ detail: object }>`
    select detail from security_events
     where user_id = ${id} and kind = 'user.second_factor_added' order by id`);
}

describe('adding the first passkey (AUTH-07)', () => {
  it('asks for a passkey that the device keeps and unlocks', async () => {
    const who = await withRight(rig, label());
    expect(await options(who.cookie)).toEqual({
      challenge: expect.stringMatching(/^[\w-]{75}$/),
      rp: { id: SITE.rpId, name: 'Kronaut' },
      user: {
        id: uuidBytes(who.id).toString('base64url'),
        name: `${who.label}@example.test`,
        displayName: `${who.label}@example.test`,
      },
      pubKeyCredParams: [-50, -49, -48, -35, -257, -7].map((alg) => ({ type: 'public-key', alg })),
      timeout: 300_000,
      excludeCredentials: [],
      authenticatorSelection: {
        residentKey: 'required',
        requireResidentKey: true,
        userVerification: 'required',
      },
      attestation: 'none',
    });
    expect(await passkeysOf(rig.root, who.id)).toEqual([]);
  });

  it('stores it, gives ten codes, ends the other sessions and opens the account alone', async () => {
    const who = await withRight(rig, label());
    await rig.rows(sql`update users set recovery_failures = 7 where id = ${who.id}`);
    const passkey = makeTestPasskey();
    const { challenge } = await options(who.cookie);
    const { id, recoveryCodes } = await added(await add(who.cookie, { challenge, passkey }));
    expect(id).toMatch(/^pky_/);
    expect(new Set(recoveryCodes).size).toBe(10);
    for (const code of recoveryCodes ?? []) expect(code).toMatch(CODE);
    expect(await sessionsOf(who.id)).toEqual([{ opened_with: 'passkey', right: false }]);
    expect(await me(rig, who.first)).toBeNull();
    expect(await me(rig, who.cookie)).toMatchObject({
      ...{ state: 'working', totp: 'none', recoveryCodesLeft: 10, setupUntil: null },
      passkeys: { counting: 1, stale: 0 },
    });
    expect(await noticesOf(rig, who.id)).toEqual(['first_passkey_added']);
    expect(await details(who.id)).toEqual([{ detail: { factor: 'passkey' } }]);
    expect(await codeCounts(rig.root, who.id)).toMatchObject({ recovery_failures: 0 });

    const [stored] = await passkeysOf(rig.root, who.id);
    const asked = (await (await post(rig, 'login/passkey/options')).json()) as {
      options: { challenge: string };
    };
    const owned = { ...passkey, id: stored?.id ?? '', userId: who.id };
    const answer = { passkey: ownAnswer(owned, asked.options.challenge) };
    expect((await post(rig, 'login/passkey', answer, 'none=')).status).toBe(200);
  });

  it('needs the 15-minute right, whatever the password says', async () => {
    const who = await newPerson(rig, label());
    for (const proof of [{}, { password: PASSWORD }]) {
      const response = await post(rig, 'passkeys/options', proof, who.cookie);
      expect(response.status).toBe(403);
      expect((await errorOf(response)).details).toEqual([
        { path: 'authorization', code: 'setup_link_needed' },
      ]);
    }
  });

  it('ends with the right that it was started on', async () => {
    const who = await withRight(rig, label());
    rig.tick({ minutes: 13 });
    const { challenge } = await options(who.cookie);
    rig.tick({ minutes: 3 });
    const late = await add(who.cookie, { challenge });
    await expectRefused(late, 'body.passkey', 'setup_expired');
    expect(await passkeysOf(rig.root, who.id)).toEqual([]);
  });

  it('is stored once when the answer is sent twice', async () => {
    const who = await withRight(rig, label());
    const old = rig.current(who.cookie);
    const { challenge } = await options(who.cookie);
    const passkey = makeTestPasskey();
    const both = await Promise.all([1, 2].map(() => add(who.cookie, { challenge, passkey })));
    const [first, second] = both.toSorted((a, b) => a.status - b.status);
    expect(first?.status).toBe(200);
    expect([401, 422]).toContain(second?.status);
    const headers = { cookie: old, origin: BASE, 'content-type': 'application/json' };
    const late = await rig.instance.app.request(`${BASE}/v1/auth/passkeys`, {
      method: 'POST',
      headers,
      body: '{}',
    });
    expect(late.status).toBe(401);
    expect(await passkeysOf(rig.root, who.id)).toHaveLength(1);
  });
});

describe('adding a passkey beside another second factor (AUTH-07)', () => {
  it('needs proof, and then makes no codes and ends no session', async () => {
    const who = await withFactor(rig, label());
    const other = cookieOf(
      await signIn(rig, who.label, { method: 'totp', code: codeFor(rig, who.secret) }),
    );
    rig.tick({ minutes: 1 });
    const unproven = await post(rig, 'passkeys/options', {}, who.cookie);
    await expectRefused(unproven, 'body', 'proof_needed');
    const wrong = await post(rig, 'passkeys/options', { password: PASSWORD }, who.cookie);
    expect(wrong.status).toBe(422);
    const { challenge } = await options(who.cookie, typed(who.secret));
    const before = rig.current(who.cookie);
    const { recoveryCodes } = await added(await add(who.cookie, { challenge }));
    expect(recoveryCodes).toBeNull();
    expect(rig.current(who.cookie)).toBe(before);
    expect(await me(rig, other)).toMatchObject({ recoveryCodesLeft: 10 });
    expect(await details(who.id)).toEqual([
      { detail: { factor: 'totp' } },
      { detail: { factor: 'passkey', further: true } },
    ]);
    expect(await noticesOf(rig, who.id)).toContain('passkey_added');
    expect(await sessionsOf(who.id)).toContainEqual({ opened_with: 'passkey', right: false });
  });

  it('takes a passkey as proof, and tells the device which ones it has', async () => {
    const who = await newPerson(rig, label());
    const own = await addTestPasskey(rig.root, who.id);
    await addTestPasskey(rig.root, who.id, { rpId: OTHER_HOST });
    const asked = await post(rig, 'passkey-proof/options', undefined, who.cookie);
    const { challenge } = ((await asked.json()) as { options: { challenge: string } }).options;
    const found = await options(who.cookie, { passkey: ownAnswer(own, challenge) });
    expect(found).toMatchObject({
      excludeCredentials: [
        { type: 'public-key', id: own.credentialId.toString('base64url'), transports: [] },
      ],
    });
    expect((await added(await add(who.cookie, found))).recoveryCodes).toBeNull();
  });

  it('works on a recovery code for 15 minutes, once, and leaves that session unproven', async () => {
    const who = await withFactor(rig, label());
    const cookie = await onRecoveryCode(who);
    const { challenge } = await options(cookie);
    await added(await add(cookie, { challenge }));
    expect(await sessionsOf(who.id)).toContainEqual({ opened_with: 'recovery_code', right: false });
    expect(await me(rig, who.cookie)).not.toBeNull();
    expect((await post(rig, 'passkeys/options', {}, cookie)).status).toBe(422);
  });

  it('lets an account whose passkeys are all for another host back in', async () => {
    const who = await withFactor(rig, label());
    await rig.rows(sql`
      update users set totp_secret_ciphertext = null, totp_nonce = null,
                       totp_wrapped_dek = null, totp_kek_version = null
       where id = ${who.id}`);
    await addTestPasskey(rig.root, who.id, { rpId: OTHER_HOST });
    expect(await me(rig, who.cookie)).toMatchObject({ state: 'stuck' });
    const alone = await post(rig, 'passkeys/options', { password: PASSWORD }, who.cookie);
    expect(alone.status).toBe(422);
    const cookie = await onRecoveryCode(who);
    await added(await add(cookie, await options(cookie)));
    expect(await me(rig, cookie)).toMatchObject({
      ...{ state: 'working', passkeys: { counting: 1, stale: 1 } },
    });
  });

  it('answers the second of two equal answers with setup_expired', async () => {
    const who = await withFactor(rig, label());
    const { challenge } = await options(who.cookie, typed(who.secret));
    await added(await add(who.cookie, { challenge }));
    await expectRefused(await add(who.cookie, { challenge }), 'body.passkey', 'setup_expired');
  });

  it('works for an authenticator app beside a passkey too', async () => {
    const who = await newPerson(rig, label());
    const own = await addTestPasskey(rig.root, who.id);
    const asked = await post(rig, 'passkey-proof/options', undefined, who.cookie);
    const { challenge } = ((await asked.json()) as { options: { challenge: string } }).options;
    const started = await begin(rig, who.cookie, { passkey: ownAnswer(own, challenge) });
    const body = { setup: started.setup, code: codeFor(rig, started.secret) };
    const response = await post(rig, 'totp/confirm', body, who.cookie);
    expect(await response.json()).toEqual({ recoveryCodes: null });
    expect((await details(who.id)).at(-1)).toEqual({ detail: { factor: 'totp', further: true } });
    expect(await noticesOf(rig, who.id)).toEqual(['app_added']);
  });
});

describe('an account with ten passkeys that count (AUTH-07)', () => {
  async function withPasskeys(count: number) {
    const who = await withFactor(rig, label());
    for (let n = 0; n < count; n++) await addTestPasskey(rig.root, who.id, { event: false });
    await addTestPasskey(rig.root, who.id, { rpId: OTHER_HOST, event: false });
    return who;
  }

  it('gets no other one, and hears so before any proof is checked', async () => {
    const who = await withPasskeys(10);
    const before = await eventsOf(rig, who.id);
    const send = () => post(rig, 'passkeys/options', typed('AAAA'), who.cookie);
    await expectRefused(await whileLineIsFull(who.id, send), 'body', 'passkey_limit', 409);
    expect(await eventsOf(rig, who.id)).toEqual(before);
  });

  it('gets none that was started when there were nine', async () => {
    const who = await withPasskeys(9);
    const { challenge } = await options(who.cookie, typed(who.secret));
    await addTestPasskey(rig.root, who.id, { event: false });
    await expectRefused(await add(who.cookie, { challenge }), 'body', 'passkey_limit', 409);
    expect(await passkeysOf(rig.root, who.id)).toHaveLength(11);
  });
});

describe('what adding a passkey refuses (AUTH-07)', () => {
  it('a challenge that is old, forged, for something else or of another session', async () => {
    const who = await withFactor(rig, label());
    const other = cookieOf(
      await signIn(rig, who.label, { method: 'totp', code: codeFor(rig, who.secret) }),
    );
    rig.tick({ minutes: 1 });
    const { challenge } = await options(who.cookie, typed(who.secret));
    const signIns = (await (await post(rig, 'login/passkey/options')).json()) as {
      options: { challenge: string };
    };
    const forged = `A${challenge.slice(1)}`;
    for (const sent of [signIns.options.challenge, forged === challenge ? 'AAAA' : forged]) {
      const response = await add(who.cookie, { challenge: sent });
      await expectRefused(response, 'body.passkey', 'setup_expired');
    }
    await expectRefused(await add(other, { challenge }), 'body.passkey', 'setup_expired');
    rig.tick({ minutes: 5 });
    await expectRefused(await add(who.cookie, { challenge }), 'body.passkey', 'setup_expired');
    expect(await passkeysOf(rig.root, who.id)).toEqual([]);
  });

  it.each([
    ['proof', 'its five minutes end', { minutes: 5 }],
    ['the right to set up', 'that right ends', { minutes: 4 }],
  ])('a challenge on %s when %s while it waits for the account', async (on, _ends, wait) => {
    const onProof = on === 'proof';
    const who = onProof ? await withFactor(rig, label()) : await withRight(rig, label());
    if (!onProof) rig.tick({ minutes: 12 });
    const proof = 'secret' in who ? typed(who.secret) : {};
    const { challenge } = await options(who.cookie, proof);
    const response = await whileHeld(
      rig.root,
      holdAccount(who.id),
      () => add(who.cookie, { challenge }),
      () => rig.tick(wait),
    );
    await expectRefused(response, 'body.passkey', 'setup_expired');
    expect(await passkeysOf(rig.root, who.id)).toEqual([]);
  });

  it('a challenge from before a change of the account', async () => {
    const who = await withFactor(rig, label());
    const { challenge } = await options(who.cookie, typed(who.secret));
    await addTestPasskey(rig.root, who.id);
    await expectRefused(await add(who.cookie, { challenge }), 'body.passkey', 'setup_expired');
  });

  it('a key that was not offered, and an answer without the unlock', async () => {
    const who = await withRight(rig, label());
    const { challenge } = await options(who.cookie);
    const passkey = makeTestPasskey('EdDSA');
    const unsupported = await add(who.cookie, { challenge, passkey });
    await expectRefused(unsupported, 'body.passkey', 'passkey_unsupported');
    const unverified = await add(who.cookie, { challenge, tweaks: { verified: false } });
    await expectRefused(unverified, 'body.passkey', 'passkey_refused');
    expect(await me(rig, who.cookie)).toMatchObject({ state: 'none' });
  });

  it('an id that anyone already has', async () => {
    const theirs = await addTestPasskey(rig.root, (await newPerson(rig, label())).id);
    const who = await withRight(rig, label());
    const { challenge } = await options(who.cookie);
    const response = await add(who.cookie, { challenge, passkey: theirs });
    await expectRefused(response, 'body.passkey', 'passkey_refused');
    expect(await me(rig, who.cookie)).toMatchObject({ state: 'none', recoveryCodesLeft: 0 });
    expect(await eventsOf(rig, who.id)).not.toContain('user.second_factor_added');
  });

  it('a name that is empty or too long, and trims the others', async () => {
    const who = await withRight(rig, label());
    const { challenge } = await options(who.cookie);
    for (const name of ['  ', 'x'.repeat(61), 'a\u0000b']) {
      await expectRefused(await add(who.cookie, { challenge, name }), 'body.name', 'name_invalid');
    }
    await added(await add(who.cookie, { challenge, name: ` ${'😀'.repeat(60)} ` }));
    expect(await namesOf(rig.root, who.id)).toEqual(['😀'.repeat(60)]);
  });
});

describe('what the server writes down about a new passkey (SEC-01)', () => {
  it('has no challenge, answer or recovery code in it', async () => {
    const who = await withRight(rig, label());
    const { challenge } = await options(who.cookie);
    const passkey = makeTestPasskey();
    const answer = registerWith(passkey, { site: SITE, challenge });
    const body = { passkey: answer, name: 'Canary' };
    const { recoveryCodes } = await added(await post(rig, 'passkeys', body, who.cookie));
    const jobs = await rig.rows(sql`select payload from graphile_worker._private_jobs`);
    const events = await rig.rows(sql`select detail from security_events`);
    const written = `${rig.lines.join('\n')}${JSON.stringify([jobs, events])}`;
    expect(written).toContain(who.id);
    const { clientDataJSON, attestationObject } = answer.response;
    const secret = [challenge, clientDataJSON, attestationObject, ...(recoveryCodes ?? [])];
    for (const canary of secret) expect(written).not.toContain(canary);
  });
});

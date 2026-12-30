import { encodePublicId } from '@kronaut/core';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { BASE, errorOf, PASSWORD, provisionTestWorkspace } from '../../../base/http/testing.ts';
import { installJobQueue } from '../../../infrastructure/jobs/job-queue.ts';
import {
  codeFor,
  cookieOf,
  eventsOf,
  me,
  newPerson,
  noticesOf,
  post,
  type SetupRig,
  send,
  setupRig,
  signIn,
  whileLineIsFull,
  withFactor,
} from '../second-factor/testing/setup-rig.ts';
import { codeCounts } from '../second-factor/testing.ts';
import { addTestPasskey, namesOf, type Owned, ownAnswer, passkeysOf, SITE } from './testing.ts';

const OTHER_HOST = 'old.example.test';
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

const label = () => `manages-${++people}`;

async function withPasskey() {
  const who = await newPerson(rig, label());
  return { ...who, passkey: await addTestPasskey(rig.root, who.id) };
}

async function withBoth() {
  const who = await withFactor(rig, label());
  return { ...who, passkey: await addTestPasskey(rig.root, who.id) };
}

async function proof(cookie: string, passkey: Owned) {
  const asked = await post(rig, 'passkey-proof/options', undefined, cookie);
  const { options } = (await asked.json()) as { options: { challenge: string } };
  return { passkey: ownAnswer(passkey, options.challenge) };
}

const typed = (secret: string) => ({ password: PASSWORD, code: codeFor(rig, secret) });

function remove(cookie: string, { id }: Pick<Owned, 'id'>, body: object): Promise<Response> {
  return post(rig, `passkeys/${encodePublicId('passkey', id)}/remove`, body, cookie);
}

function rename(cookie: string, { id }: Pick<Owned, 'id'>, body: object): Promise<Response> {
  const path = `passkeys/${encodePublicId('passkey', id)}`;
  return send(rig, { method: 'PATCH', path }, body, cookie);
}

async function codesOf(response: Response): Promise<string[] | null> {
  expect(response.status).toBe(200);
  return ((await response.json()) as { recoveryCodes: string[] | null }).recoveryCodes;
}

async function expectKept(response: Response): Promise<void> {
  expect(response.status).toBe(422);
  expect((await errorOf(response)).details).toEqual([
    { path: 'body', code: 'second_factor_needed' },
  ]);
}

describe('the list of passkeys (AUTH-07)', () => {
  it("shows the person's own, and which were made for another host", async () => {
    const who = await withPasskey();
    const stale = await addTestPasskey(rig.root, who.id, { rpId: OTHER_HOST, synced: false });
    await withPasskey();
    await post(rig, 'reauthenticate', await proof(who.cookie, who.passkey), who.cookie);
    const response = await rig.instance.app.request(`${BASE}/v1/auth/passkeys`, {
      headers: { cookie: rig.current(who.cookie) },
    });
    const time = expect.stringMatching(/^\d{4}-.*Z$/);
    expect(await response.json()).toEqual({
      host: SITE.rpId,
      items: [
        {
          ...{ id: encodePublicId('passkey', who.passkey.id), name: 'Passkey 1' },
          ...{ createdAt: time, lastUsedAt: time, synced: true, state: 'counts' },
        },
        {
          ...{ id: encodePublicId('passkey', stale.id), name: 'Passkey 1' },
          ...{ createdAt: time, lastUsedAt: null, synced: false, state: 'other_host' },
        },
      ],
    });
  });
});

describe('renaming a passkey (AUTH-07)', () => {
  it('needs proof and changes only the name', async () => {
    const who = await withBoth();
    const kinds = await eventsOf(rig, who.id);
    const wrong = await rename(who.cookie, who.passkey, { password: PASSWORD, name: 'Swapped' });
    expect(wrong.status).toBe(422);
    expect(await namesOf(rig.root, who.id)).toEqual(['Passkey 1']);
    const body = { ...typed(who.secret), name: ' Laptop ' };
    expect((await rename(who.cookie, who.passkey, body)).status).toBe(204);
    expect(await namesOf(rig.root, who.id)).toEqual(['Laptop']);
    const proven = { ...(await proof(who.cookie, who.passkey)), name: 'Phone' };
    expect((await rename(who.cookie, who.passkey, proven)).status).toBe(204);
    expect(await namesOf(rig.root, who.id)).toEqual(['Phone']);
    expect((await eventsOf(rig, who.id)).slice(kinds.length)).toEqual([
      'auth.reauth_failed',
      'auth.passkey_used',
    ]);
    expect(await me(rig, who.cookie)).toMatchObject({ recoveryCodesLeft: 10 });
  });

  it('refuses an empty name', async () => {
    const who = await withPasskey();
    const response = await rename(who.cookie, who.passkey, { password: PASSWORD, name: ' ' });
    expect((await errorOf(response)).details).toEqual([
      { path: 'body.name', code: 'name_invalid' },
    ]);
  });
});

describe('removing a passkey (AUTH-07)', () => {
  it('makes new codes and ends the other sessions while an app stays', async () => {
    const who = await withBoth();
    const other = cookieOf(
      await signIn(rig, who.label, { method: 'totp', code: codeFor(rig, who.secret) }),
    );
    const codes = await codesOf(
      await remove(who.cookie, who.passkey, await proof(who.cookie, who.passkey)),
    );
    expect(new Set(codes).size).toBe(10);
    expect(await passkeysOf(rig.root, who.id)).toEqual([]);
    expect(await me(rig, other)).toBeNull();
    expect(await me(rig, who.cookie)).toMatchObject({ state: 'working', recoveryCodesLeft: 10 });
    expect((await eventsOf(rig, who.id)).at(-1)).toBe('user.second_factor_removed');
    expect(await noticesOf(rig, who.id)).toContain('passkey_removed');
    const use = (code = '') => signIn(rig, who.label, { method: 'recovery_code', code });
    expect((await use(who.codes[1])).status).toBe(422);
    expect((await use(codes?.[0])).status).toBe(200);
  });

  it('ends the right to set up that a recovery code gave', async () => {
    const who = await withBoth();
    const code = who.codes[0] ?? '';
    const cookie = cookieOf(await signIn(rig, who.label, { method: 'recovery_code', code }));
    expect((await post(rig, 'passkeys/options', {}, cookie)).status).toBe(200);
    await codesOf(await remove(cookie, who.passkey, typed(who.secret)));
    expect(await me(rig, cookie)).toMatchObject({ state: 'working', setupUntil: null });
    const response = await post(rig, 'passkeys/options', {}, cookie);
    expect((await errorOf(response)).details).toEqual([{ path: 'body', code: 'proof_needed' }]);
  });

  it('takes the codes and both counts along when nothing stays', async () => {
    const who = await withPasskey();
    await rig.rows(sql`update users set recovery_failures = 100, recovery_off_at = now()
                        where id = ${who.id}`);
    await rig.rows(sql`insert into user_recovery_codes (user_id, code_hash)
                       values (${who.id}, decode(repeat('ab', 32), 'hex'))`);
    const body = await proof(who.cookie, who.passkey);
    expect(await codesOf(await remove(who.cookie, who.passkey, body))).toBeNull();
    expect(await me(rig, who.cookie)).toMatchObject({ state: 'none', recoveryCodesLeft: 0 });
    expect(await codeCounts(rig.root, who.id)).toEqual(CLEAN);
    expect(await noticesOf(rig, who.id)).toEqual(['last_passkey_removed']);
    expect((await post(rig, 'passkeys/options', {}, who.cookie)).status).toBe(403);
  });

  it('keeps the last working one of a person who must have it, and uses the proof up', async () => {
    const who = await withPasskey();
    await provisionTestWorkspace(rig.db, who.id, `${who.label}-agency`);
    await addTestPasskey(rig.root, who.id, { rpId: OTHER_HOST });
    const body = await proof(who.cookie, who.passkey);
    await expectKept(await remove(who.cookie, who.passkey, body));
    expect(await passkeysOf(rig.root, who.id)).toHaveLength(2);
    expect((await post(rig, 'reauthenticate', body, who.cookie)).status).toBe(422);
    expect(await noticesOf(rig, who.id)).toEqual([]);
  });

  it('keeps the last one of an owner whose workspace is closed', async () => {
    const who = await withPasskey();
    const workspaceId = await provisionTestWorkspace(rig.db, who.id, `${who.label}-agency`);
    const closed = await rig.rows(sql`update workspaces set deletion_requested_at = now()
                                       where id = ${workspaceId} returning id`);
    expect(closed).toHaveLength(1);
    const body = await proof(who.cookie, who.passkey);
    await expectKept(await remove(who.cookie, who.passkey, body));
    expect(await passkeysOf(rig.root, who.id)).toHaveLength(1);
  });

  it('lets that person remove either one while the other works', async () => {
    const first = await withBoth();
    await provisionTestWorkspace(rig.db, first.id, `${first.label}-agency`);
    const withoutPasskey = await remove(first.cookie, first.passkey, typed(first.secret));
    expect(await codesOf(withoutPasskey)).toHaveLength(10);
    const second = await withBoth();
    await provisionTestWorkspace(rig.db, second.id, `${second.label}-agency`);
    const body = await proof(second.cookie, second.passkey);
    const withoutApp = await post(rig, 'totp/remove', body, second.cookie);
    expect(await codesOf(withoutApp)).toHaveLength(10);
    expect(await me(rig, second.cookie)).toMatchObject({ state: 'working', totp: 'none' });
    expect(await noticesOf(rig, second.id)).toContain('app_removed');
  });

  it('leaves one of two that are removed at once', async () => {
    const who = await withPasskey();
    await provisionTestWorkspace(rig.db, who.id, `${who.label}-agency`);
    const second = await addTestPasskey(rig.root, who.id);
    const bodies = [await proof(who.cookie, who.passkey), await proof(who.cookie, second)];
    const both = await Promise.all([
      remove(who.cookie, who.passkey, bodies[0] ?? {}),
      remove(who.cookie, second, bodies[1] ?? {}),
    ]);
    const refused = both.filter(({ status }) => status !== 200);
    expect(refused).toHaveLength(1);
    // The first removal ends the session and the challenge. Which one the second meets depends on how far it had come.
    for (const response of refused.filter(({ status }) => status !== 401)) {
      expect(response.status).toBe(422);
      const { details } = await errorOf(response);
      expect(details).toEqual([{ path: 'body.passkey', code: 'passkey_refused' }]);
    }
    expect(await passkeysOf(rig.root, who.id)).toHaveLength(1);
  });

  it('takes one for another host away from a person who has a working one', async () => {
    const who = await withPasskey();
    await provisionTestWorkspace(rig.db, who.id, `${who.label}-agency`);
    const stale = await addTestPasskey(rig.root, who.id, { rpId: OTHER_HOST });
    const body = await proof(who.cookie, who.passkey);
    expect(await codesOf(await remove(who.cookie, stale, body))).toHaveLength(10);
    expect(await passkeysOf(rig.root, who.id)).toMatchObject([{ id: who.passkey.id }]);
  });
});

describe("another person's passkey (AUTH-07)", () => {
  it('answers 404 before any proof is checked', async () => {
    const who = await withPasskey();
    const theirs = (await withPasskey()).passkey;
    const before = await eventsOf(rig, who.id);
    const wrong = { password: 'not the right password' };
    const removed = await whileLineIsFull(who.id, () => remove(who.cookie, theirs, wrong));
    const renamed = await whileLineIsFull(who.id, () =>
      rename(who.cookie, theirs, { ...wrong, name: 'Mine' }),
    );
    expect([removed.status, renamed.status]).toEqual([404, 404]);
    expect(await eventsOf(rig, who.id)).toEqual(before);
    expect(await namesOf(rig.root, theirs.userId)).toEqual(['Passkey 1']);
  });
});

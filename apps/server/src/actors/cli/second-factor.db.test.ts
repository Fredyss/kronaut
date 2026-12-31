import { randomBytes } from 'node:crypto';
import { createKeyring } from '@kronaut/credentials';
import { createDatabase, type Database } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { type RawBuilder, sql } from 'kysely';
import { pino } from 'pino';
import { Temporal } from 'temporal-polyfill';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  BASE,
  createTestInstance,
  createTestUser,
  loginAs,
  PASSWORD,
  type TestInstance,
} from '../../base/http/testing.ts';
import { issueResetToken } from '../../identity/auth/one-time-tokens/reset-token.ts';
import { addTestPasskey, passkeysOf } from '../../identity/auth/passkeys/testing.ts';
import { lockAccount } from '../../identity/auth/second-factor/account.ts';
import {
  addTestFactor,
  addTestRecoveryCode,
  codeCounts,
} from '../../identity/auth/second-factor/testing.ts';
import { NEVER_RESTORED } from '../../identity/auth/testing.ts';
import { installJobQueue } from '../../infrastructure/jobs/job-queue.ts';
import { whileHeld } from '../../testing/lock-wait.ts';
import { clearSecondFactor, missingSecondFactor, secondFactorLink } from './second-factor.ts';

const CLI = { kind: 'cli' } as const;
const NEW_PASSWORD = 'a brand new passphrase';
const RECOVERY = 'ABCD1234EFGH5678';

let test: TestDatabase;
let owner: Database;
let db: Database;
let operator: Database;
let brokerDb: Database;
let instance: TestInstance;
const keyring = createKeyring(new Map([[1, randomBytes(32)]]));
const logger = pino({ level: 'silent' });

beforeAll(async () => {
  test = await startTestDatabase();
  owner = createDatabase({ connectionString: test.ownerUrl });
  await installJobQueue(test.ownerUrl, owner);
  db = createDatabase({ connectionString: test.appUrl });
  operator = createDatabase({ connectionString: test.operatorUrl });
  brokerDb = createDatabase({ connectionString: test.brokerUrl });
  instance = createTestInstance({ db, brokerDb, keyring });
});

afterAll(async () => {
  await Promise.all([db?.destroy(), owner?.destroy(), operator?.destroy(), brokerDb?.destroy()]);
  await test?.stop();
});

async function rows<T>(query: RawBuilder<T>): Promise<T[]> {
  return await owner.withActor(CLI, async (trx) => (await query.execute(trx)).rows);
}

function linkDeps(using: Database = db) {
  return {
    db: using,
    setupLinkKey: instance.deps.keys.setupLink,
    publicUrl: new URL(BASE),
    now: Temporal.Now.instant(),
    logger,
  };
}

function clear(label: string, using: Database = db) {
  const deps = { ...linkDeps(using), operator };
  return clearSecondFactor(deps, `${label}@example.test`);
}

async function post(path: string, body: unknown): Promise<Response> {
  return await instance.app.request(`${BASE}/v1/auth/${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
}

async function personWithFactor(label: string): Promise<string> {
  const id = await createTestUser(db, label);
  await loginAs(instance.app, label);
  await addTestFactor(owner, keyring, id);
  await addTestRecoveryCode(owner, instance.deps.keys.recoveryCode, id, RECOVERY);
  return id;
}

async function guess(label: string, times: number, password = PASSWORD): Promise<void> {
  const started = await post('login', { email: `${label}@example.test`, password });
  const { challenge } = (await started.json()) as { challenge: string };
  for (let count = 0; count < times; count++) {
    await rows(sql`update rate_buckets set blocked_until = null where key like 'endpoint:login:%'`);
    const wrong = { challenge, method: 'recovery_code', code: '0000-0000-0000-0000' };
    expect((await post('login/code', wrong)).status).toBe(422);
  }
}

async function resetPassword(id: string, password = NEW_PASSWORD, status = 200): Promise<void> {
  const user = await db.withActor({ kind: 'user', id }, (trx) =>
    lockAccount(trx, id, 'kronaut.example.test'),
  );
  const token = issueResetToken(instance.deps.keys.reset, {
    userId: id,
    passwordHash: user?.passwordHash ?? null,
    restored: NEVER_RESTORED,
    now: Temporal.Now.instant(),
  });
  expect((await post('password', { token, password })).status).toBe(status);
}

async function factorOf(id: string) {
  const [row] = await rows(sql<{
    seed: boolean;
    seeds: number;
    step: string | null;
    codes: number;
  }>`
    select totp_seed_id is not null as seed,
           (select count(*)::int from user_totp_seeds where user_id = u.id) as seeds, totp_last_step as step,
           (select count(*)::int from user_recovery_codes where user_id = u.id) as codes
      from users u where id = ${id}`);
  return row;
}

async function sessionsOf(id: string): Promise<number> {
  return (await rows(sql`select id from sessions where user_id = ${id}`)).length;
}

async function clearsOf(id: string): Promise<number> {
  const kind = 'cli.second_factor_cleared';
  return (await rows(sql`select id from security_events where user_id = ${id} and kind = ${kind}`))
    .length;
}

async function noticesOf(id: string): Promise<unknown[]> {
  const jobs = await rows(sql<{ notice: string }>`
    select payload->>'notice' as notice from graphile_worker._private_jobs
     where payload->>'userId' = ${id} order by id`);
  return jobs.map(({ notice }) => notice);
}

describe('kronaut user clear-second-factor (AUTH-06)', () => {
  it('removes the factor and every session of that person only, and mails them', async () => {
    const id = await personWithFactor('lost');
    const other = await personWithFactor('other');
    await expect(clear('lost')).resolves.toEqual({
      userId: id,
      mailQueued: true,
      link: expect.stringContaining(`${BASE}/setup-link#token=kro_sul_`),
    });
    expect(await factorOf(id)).toEqual({ seed: false, seeds: 0, step: null, codes: 0 });
    expect(await sessionsOf(id)).toBe(0);
    expect(await clearsOf(id)).toBe(1);
    expect(await noticesOf(id)).toEqual(['second_factor_cleared']);
    expect(await factorOf(other)).toEqual({ seed: true, seeds: 1, step: null, codes: 1 });
    expect(await sessionsOf(other)).toBe(1);
    expect(await clearsOf(other)).toBe(0);
    const signedIn = await post('login', { email: 'lost@example.test', password: PASSWORD });
    expect(await signedIn.json()).toMatchObject({ status: 'signed_in' });
  });

  it('removes every passkey, also one made for another host (AUTH-07)', async () => {
    const id = await createTestUser(db, 'keyed');
    await addTestPasskey(owner, id);
    await addTestPasskey(owner, id, { rpId: 'old.example.test' });
    const other = await createTestUser(db, 'keyed-too');
    await addTestPasskey(owner, other);
    await expect(clear('keyed')).resolves.toMatchObject({ link: expect.any(String) });
    expect(await passkeysOf(owner, id)).toEqual([]);
    expect(await passkeysOf(owner, other)).toHaveLength(1);
    const signedIn = await post('login', { email: 'keyed@example.test', password: PASSWORD });
    expect(await signedIn.json()).toMatchObject({ status: 'signed_in' });
  });

  it('clears after four wrong codes and resets the count', async () => {
    const id = await personWithFactor('clumsy');
    await guess('clumsy', 4);
    await clear('clumsy');
    expect(await codeCounts(owner, id)).toMatchObject({ recovery_failures: 0 });
  });

  it('refuses after five wrong codes until the password is new', async () => {
    const id = await personWithFactor('guessed');
    await guess('guessed', 5);
    await expect(clear('guessed')).rejects.toThrow('nothing was changed');
    expect(await factorOf(id)).toEqual({ seed: true, seeds: 1, step: null, codes: 1 });
    expect(await sessionsOf(id)).toBe(1);
    expect(await clearsOf(id)).toBe(0);
    await resetPassword(id, PASSWORD, 422);
    await expect(clear('guessed')).rejects.toThrow('nothing was changed');
    await resetPassword(id);
    await clear('guessed');
    expect(await factorOf(id)).toEqual({ seed: false, seeds: 0, step: null, codes: 0 });
    expect(await codeCounts(owner, id)).toMatchObject({ recovery_failures: 0 });
  });

  it('refuses when five wrong codes follow a password change', async () => {
    const id = await personWithFactor('guessed-again');
    await resetPassword(id);
    await guess('guessed-again', 5, NEW_PASSWORD);
    await expect(clear('guessed-again')).rejects.toThrow('nothing was changed');
    expect(await factorOf(id)).toMatchObject({ seed: true });
  });

  it.each(['totp_off_at', 'recovery_off_at'])('refuses while %s is set', async (column) => {
    const label = column.replaceAll('_', '-');
    const id = await personWithFactor(label);
    await rows(sql`update users set ${sql.ref(column)} = now() where id = ${id}`);
    await expect(clear(label)).rejects.toThrow('nothing was changed');
    await resetPassword(id);
    await clear(label);
    expect(await codeCounts(owner, id)).toMatchObject({ totp_off: false, recovery_off: false });
  });

  it('judges the wrong codes that arrive while it waits for the account', async () => {
    const id = await personWithFactor('racing');
    const outcome = whileHeld(
      owner,
      async (trx) => {
        await sql`update users set totp_failures = 5 where id = ${id}`.execute(trx);
        await sql`insert into security_events (user_id, kind) values (${id}, 'auth.code_failed')`.execute(
          trx,
        );
      },
      async () => {
        await clear('racing');
        return new Response();
      },
    );
    await expect(outcome).rejects.toThrow('nothing was changed');
    expect(await factorOf(id)).toMatchObject({ seed: true });
  });

  it('stands when the mail cannot be queued, and says so', async () => {
    const id = await personWithFactor('unmailed');
    const broken: Database = {
      ...db,
      withActor: (actor, fn) =>
        actor.kind === 'user' ? Promise.reject(new Error('no queue')) : db.withActor(actor, fn),
    };
    await expect(clear('unmailed', broken)).resolves.toEqual({
      userId: id,
      mailQueued: false,
      link: null,
    });
    expect(await factorOf(id)).toMatchObject({ seed: false });
    expect(await noticesOf(id)).toEqual([]);
  });

  it('names an unknown address', async () => {
    await expect(clear('nobody')).rejects.toThrow('no active user has this email');
  });
});

async function open(link: string | null): Promise<number> {
  const token = link?.split('#token=')[1];
  return (await post('setup-link/open', { token, password: PASSWORD })).status;
}

describe('kronaut user second-factor-link (AUTH-06)', () => {
  const linkFor = (label: string) => secondFactorLink(linkDeps(), `${label}@example.test`);

  it('makes a link that opens once, and records it', async () => {
    const id = await createTestUser(db, 'linked');
    const link = await linkFor('linked');
    expect(await open(link)).toBe(204);
    expect(await open(link)).toBe(400);
    const events = await rows(sql`
      select id from security_events where user_id = ${id} and kind = 'cli.setup_link_issued'`);
    expect(events).toHaveLength(1);
  });

  it('comes with a clear, which kills the links before it', async () => {
    await createTestUser(db, 'cleared');
    const before = await linkFor('cleared');
    const { link } = await clear('cleared');
    expect(await open(before)).toBe(400);
    expect(await open(link)).toBe(204);
  });

  it('is refused with a factor, without a password and for an unknown address', async () => {
    await personWithFactor('linked-already');
    await expect(linkFor('linked-already')).rejects.toThrow('has a second factor already');
    for (const rpId of ['kronaut.example.test', 'old.example.test']) {
      const label = `linked-${rpId.split('.')[0]}`;
      await addTestPasskey(owner, await createTestUser(db, label), { rpId });
      await expect(linkFor(label)).rejects.toThrow('has a second factor already');
    }
    const id = await createTestUser(db, 'no-password');
    await rows(sql`update users set password_hash = null where id = ${id}`);
    await expect(linkFor('no-password')).rejects.toThrow('has no password yet');
    await expect(clear('no-password')).resolves.toMatchObject({ link: null });
    await expect(linkFor('nobody')).rejects.toThrow('no active user has this email');
  });
});

async function workspaceNamed(name: string): Promise<string> {
  const [workspace] = await rows(sql<{ id: string }>`
    with org as (insert into organizations (name) values (${name}) returning id)
    insert into workspaces (organization_id, name, slug, timezone)
    select id, ${name}, ${name}, 'Europe/Bratislava' from org returning id`);
  return workspace?.id ?? '';
}

describe('kronaut user second-factor-missing (AUTH-06)', () => {
  it('lists exactly the people who must have a second factor and have no working one', async () => {
    const agency = await workspaceNamed('agency');
    const member = async (label: string, role: string, approves = false, workspace = agency) => {
      const id = await createTestUser(db, label);
      await rows(sql`insert into memberships (workspace_id, user_id, role, can_approve)
                     values (${workspace}, ${id}, ${role}, ${approves})`);
      return id;
    };
    const leaving = await workspaceNamed('leaving');
    await member('list-leaving', 'owner', false, leaving);
    await member('list-leaving-admin', 'admin', true, leaving);
    await member('list-leaving-editor', 'editor', false, leaving);
    await rows(sql`update workspaces set deletion_requested_at = now() where id = ${leaving}`);
    for (const role of ['owner', 'admin', 'editor', 'contributor', 'viewer', 'client']) {
      await member(`list-${role}`, role);
    }
    await member('list-approver', 'client', true);
    await addTestFactor(owner, keyring, await member('list-coded', 'owner'));
    const rpId = 'example.test';
    await addTestPasskey(owner, await member('list-keyed', 'owner'), { rpId });
    const moved = await member('list-moved', 'editor');
    await addTestPasskey(owner, moved, { rpId: 'old.example.test' });
    const off = await member('list-off', 'editor');
    await addTestFactor(owner, keyring, off);
    await rows(sql`update users set totp_off_at = now() where id = ${off}`);
    await addTestPasskey(owner, await createTestUser(db, 'list-keyed-admin'), { rpId });
    const movedAdmin = await createTestUser(db, 'list-moved-admin');
    await addTestPasskey(owner, movedAdmin, { rpId: 'old.example.test' });
    await createTestUser(db, 'list-loner');
    await addTestFactor(owner, keyring, await createTestUser(db, 'list-coded-admin'));
    const admins = ['loner', 'coded-admin', 'keyed-admin', 'moved-admin', 'owner', 'ghost'];
    const instanceAdmins = [...admins, 'ghost'].map((label) => `list-${label}@example.test`);
    const found = await missingSecondFactor({ db, operator }, { rpId, instanceAdmins });
    expect(found).toEqual({
      emails: [
        ...['admin', 'approver', 'editor', 'leaving', 'moved', 'off', 'owner'],
        ...['loner', 'moved-admin'],
      ].map((label) => `list-${label}@example.test`),
      withoutAccount: ['list-ghost@example.test'],
    });
  });
});

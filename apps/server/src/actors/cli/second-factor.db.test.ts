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
import { issueResetToken } from '../../identity/auth/reset-token.ts';
import {
  addTestFactor,
  addTestRecoveryCode,
  codeCounts,
} from '../../identity/auth/second-factor/testing.ts';
import { readPasswordHash } from '../../identity/auth/store.ts';
import { installJobQueue } from '../../infrastructure/jobs/job-queue.ts';
import { whileHeld } from '../../testing/lock-wait.ts';
import { clearSecondFactor, missingSecondFactor } from './second-factor.ts';

const CLI = { kind: 'cli' } as const;
const NEW_PASSWORD = 'a brand new passphrase';
const RECOVERY = 'ABCD1234EFGH5678';

let test: TestDatabase;
let owner: Database;
let db: Database;
let operator: Database;
let instance: TestInstance;
const keyring = createKeyring(new Map([[1, randomBytes(32)]]));
const logger = pino({ level: 'silent' });

beforeAll(async () => {
  test = await startTestDatabase();
  owner = createDatabase({ connectionString: test.ownerUrl });
  await installJobQueue(test.ownerUrl, owner);
  db = createDatabase({ connectionString: test.appUrl });
  operator = createDatabase({ connectionString: test.operatorUrl });
  instance = createTestInstance({ db, keyring });
});

afterAll(async () => {
  await Promise.all([db?.destroy(), owner?.destroy(), operator?.destroy()]);
  await test?.stop();
});

async function rows<T>(query: RawBuilder<T>): Promise<T[]> {
  return await owner.withActor(CLI, async (trx) => (await query.execute(trx)).rows);
}

function clear(label: string, using: Database = db) {
  const deps = { db: using, operator, now: Temporal.Now.instant(), logger };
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

async function resetPassword(id: string, password = NEW_PASSWORD, status = 204): Promise<void> {
  const user = await db.withActor({ kind: 'user', id }, (trx) => readPasswordHash(trx, id));
  const token = issueResetToken(instance.deps.keys.reset, {
    userId: id,
    passwordHash: user?.password_hash ?? null,
    now: Temporal.Now.instant(),
  });
  expect((await post('password', { token, password })).status).toBe(status);
}

async function factorOf(id: string) {
  const [row] = await rows(sql<{ seed: boolean; step: string | null; codes: number }>`
    select totp_secret_ciphertext is not null as seed, totp_last_step as step,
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
    await expect(clear('lost')).resolves.toEqual({ userId: id, mailQueued: true });
    expect(await factorOf(id)).toEqual({ seed: false, step: null, codes: 0 });
    expect(await sessionsOf(id)).toBe(0);
    expect(await clearsOf(id)).toBe(1);
    expect(await noticesOf(id)).toEqual(['second_factor_cleared']);
    expect(await factorOf(other)).toEqual({ seed: true, step: null, codes: 1 });
    expect(await sessionsOf(other)).toBe(1);
    expect(await clearsOf(other)).toBe(0);
    const signedIn = await post('login', { email: 'lost@example.test', password: PASSWORD });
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
    expect(await factorOf(id)).toEqual({ seed: true, step: null, codes: 1 });
    expect(await sessionsOf(id)).toBe(1);
    expect(await clearsOf(id)).toBe(0);
    await resetPassword(id, PASSWORD, 422);
    await expect(clear('guessed')).rejects.toThrow('nothing was changed');
    await resetPassword(id);
    await clear('guessed');
    expect(await factorOf(id)).toEqual({ seed: false, step: null, codes: 0 });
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
    await expect(clear('unmailed', broken)).resolves.toEqual({ userId: id, mailQueued: false });
    expect(await factorOf(id)).toMatchObject({ seed: false });
    expect(await noticesOf(id)).toEqual([]);
  });

  it('names an unknown address', async () => {
    await expect(clear('nobody')).rejects.toThrow('no active user has this email');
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
  it('lists exactly the people who must have a second factor and have none', async () => {
    const agency = await workspaceNamed('agency');
    const member = async (label: string, role: string, approves = false, workspace = agency) => {
      const id = await createTestUser(db, label);
      await rows(sql`insert into memberships (workspace_id, user_id, role, can_approve)
                     values (${workspace}, ${id}, ${role}, ${approves})`);
      return id;
    };
    const leaving = await workspaceNamed('leaving');
    await member('list-leaving', 'owner', true, leaving);
    await rows(sql`update workspaces set deletion_requested_at = now() where id = ${leaving}`);
    for (const role of ['owner', 'admin', 'editor', 'contributor', 'viewer', 'client']) {
      await member(`list-${role}`, role);
    }
    await member('list-approver', 'client', true);
    await addTestFactor(owner, keyring, await member('list-coded', 'owner'));
    await createTestUser(db, 'list-loner');
    await addTestFactor(owner, keyring, await createTestUser(db, 'list-coded-admin'));
    const instanceAdmins = ['loner', 'coded-admin', 'owner', 'ghost', 'ghost'].map(
      (label) => `list-${label}@example.test`,
    );
    const found = await missingSecondFactor(
      { db, operator },
      { rpId: 'example.test', instanceAdmins },
    );
    expect(found).toEqual({
      emails: ['admin', 'approver', 'editor', 'owner', 'loner'].map(
        (label) => `list-${label}@example.test`,
      ),
      withoutAccount: ['list-ghost@example.test'],
    });
  });
});

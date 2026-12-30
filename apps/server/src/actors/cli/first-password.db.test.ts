import { execFile } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { join } from 'node:path';
import { setTimeout } from 'node:timers/promises';
import { promisify } from 'node:util';
import { createDatabase, type Database } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import type { Mailer, MailMessage } from '@kronaut/egress/smtp';
import * as cs from '@kronaut/i18n/mail/messages/cs';
import * as en from '@kronaut/i18n/mail/messages/en';
import * as sk from '@kronaut/i18n/mail/messages/sk';
import { runOnce } from 'graphile-worker';
import { type RawBuilder, sql } from 'kysely';
import { pino } from 'pino';
import { Temporal } from 'temporal-polyfill';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { deriveHttpKeys } from '../../base/http/pipeline/kernel.ts';
import { BASE, createTestInstance, type TestInstance } from '../../base/http/testing.ts';
import { firstPasswordDeps } from '../../identity/auth/first-password.ts';
import { securityNoticeTask } from '../../identity/auth/security-notice.ts';
import { installJobQueue, jobLogger } from '../../infrastructure/jobs/job-queue.ts';
import { JOBS } from '../../infrastructure/jobs/jobs.ts';
import { createOwner, resetPassword, type UserCommandDeps } from './users.ts';

const PASSWORD = 'canary-41ce passphrase';
const PAUSED_MINUTES = 15;
const ADMIN = 'admin@example.test';
const SECRET = randomBytes(32);
const CLI_PATH = join(import.meta.dirname, '../../cli.ts');

let test: TestDatabase;
let root: Database;
let db: Database;
let instance: TestInstance;
let now: Temporal.Instant;
let people = 0;
let lines: string[] = [];
let sent: MailMessage[] = [];

const logger = pino({ level: 'debug' }, { write: (line: string) => lines.push(line) });
const mailer: Mailer = {
  async send(message) {
    sent.push(message);
    return 'sent';
  },
  close() {},
};

async function asOwner<T>(query: RawBuilder<T>): Promise<T[]> {
  return await root.withActor({ kind: 'cli' }, async (trx) => (await query.execute(trx)).rows);
}

function commandDeps(instanceAdmins: readonly string[] = []): UserCommandDeps {
  const resetKey = instance.deps.keys.reset;
  const now = Temporal.Now.instant();
  return { db, resetKey, publicUrl: new URL(BASE), instanceAdmins, now, logger };
}

async function newOwner(locale?: string) {
  const label = `new-${++people}`;
  const email = `${label}@example.test`;
  const input = { email, name: label, workspace: label, timezone: 'Europe/Bratislava', locale };
  return { email, ...(await createOwner(commandDeps(), input)) };
}

function jobs() {
  return asOwner(sql<{ payload: Record<string, string>; wait_minutes: number }>`
    select payload, round(extract(epoch from run_at - now()) / 60)::int as wait_minutes
      from graphile_worker._private_jobs order by id
  `);
}

async function work(using: Mailer | null = mailer): Promise<void> {
  const firstPassword = firstPasswordDeps({
    secret: SECRET,
    publicUrl: new URL(BASE),
    instanceAdmins: [ADMIN],
  });
  await runOnce({
    connectionString: test.appUrl,
    logger: jobLogger(logger),
    noHandleSignals: true,
    taskList: {
      [JOBS.securityNotice]: securityNoticeTask({ db, mailer: using, logger, firstPassword }),
    },
  });
  await vi.waitFor(async () => {
    const locked = await asOwner(sql`
      select 1 from graphile_worker._private_jobs where locked_at is not null
      union all
      select 1 from graphile_worker._private_job_queues where locked_at is not null
    `);
    expect(locked).toEqual([]);
  });
}

function mailedToken(message = sent.at(-1)): string {
  const [, token] = message?.text.match(/\/reset-password#token=(\S+)/) ?? [];
  if (token === undefined) throw new Error('the email holds no link');
  return token;
}

async function setPassword(token: string, password = PASSWORD): Promise<number> {
  const response = await instance.app.request(`${BASE}/v1/auth/password`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ token, password }),
  });
  return response.status;
}

function runCreate(email: string, options: string[], env: Record<string, string> = {}) {
  const account = ['--email', email, '--name', email, '--workspace', email, '--timezone', 'UTC'];
  return promisify(execFile)(
    process.execPath,
    [CLI_PATH, 'user', 'create', '--owner', ...account, ...options],
    {
      env: {
        PATH: process.env.PATH ?? '',
        LANG: 'C',
        KRONAUT_DATABASE_URL: test.appUrl,
        KRONAUT_PUBLIC_URL: BASE,
        KRONAUT_SECRET: SECRET.toString('base64'),
        ...env,
      },
    },
  );
}

function pause(paused: boolean): Promise<unknown> {
  return asOwner(sql`
    insert into instance_state (instance_id, publishing_paused, paused_reason)
    values (gen_random_uuid(), ${paused}, ${paused ? 'operator' : null})
    on conflict (singleton) do update
      set publishing_paused = excluded.publishing_paused, paused_reason = excluded.paused_reason
  `);
}

beforeAll(async () => {
  test = await startTestDatabase();
  root = createDatabase({ connectionString: test.ownerUrl });
  db = createDatabase({ connectionString: test.appUrl });
  await installJobQueue(test.ownerUrl, root);
  instance = createTestInstance({ db, logger, clock: () => now, keys: deriveHttpKeys(SECRET) });
});

beforeEach(async () => {
  await asOwner(sql`delete from graphile_worker._private_jobs`);
  now = Temporal.Now.instant();
  lines = [];
  sent = [];
});

afterAll(async () => {
  await root?.destroy();
  await db?.destroy();
  await test?.stop();
});

describe('the mailed link for a first password (AUTH-08)', () => {
  it.each([
    ['en', en],
    ['sk', sk],
    ['cs', cs],
  ])('goes to a new owner once, in %s', async (locale, messages) => {
    const { email } = await newOwner(locale);
    await work();
    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({ to: email, subject: messages.first_password_subject({}) });
    const url = `${BASE}/reset-password#token=${mailedToken()}`;
    expect(sent[0]?.text).toContain(messages.first_password_open({ url }));
    expect(sent[0]?.text).toContain(messages.first_password_again({}));
    expect(await jobs()).toEqual([]);
  });

  it('still works just before 72 hours, and only once', async () => {
    await newOwner();
    await work();
    now = Temporal.Now.instant().add({ hours: 71, minutes: 59 });
    expect(await setPassword(mailedToken())).toBe(200);
    expect(await setPassword(mailedToken(), 'another fresh passphrase')).toBe(400);
  });

  it('is dead after 72 hours', async () => {
    await newOwner();
    await work();
    now = Temporal.Now.instant().add({ hours: 72 });
    expect(await setPassword(mailedToken())).toBe(400);
  });

  it('dies when the printed link sets the password first', async () => {
    const { link } = await newOwner();
    await work();
    expect(await setPassword(new URL(link).hash.slice('#token='.length))).toBe(200);
    expect(await setPassword(mailedToken(), 'another fresh passphrase')).toBe(400);
  });

  it('dies with a restore', async () => {
    await newOwner();
    await work();
    await pause(false);
    await asOwner(sql`update instance_state set restore_epoch = restore_epoch + 1`);
    expect(await setPassword(mailedToken())).toBe(400);
  });

  it('is not mailed once the account has a password', async () => {
    const { link } = await newOwner();
    expect(await setPassword(new URL(link).hash.slice('#token='.length))).toBe(200);
    await work();
    expect(sent).toEqual([]);
    expect(await jobs()).toEqual([]);
  });

  it('is in English when no language is chosen, and an unknown one is refused', async () => {
    await expect(newOwner('de')).rejects.toThrow('--locale');
    await newOwner();
    await work();
    expect(sent.map(({ subject }) => subject)).toEqual([en.first_password_subject({})]);
  });

  it('is in the language that the command line names', async () => {
    const email = 'command@example.test';
    const { stderr } = await runCreate(email, ['--locale', 'sk']);
    expect(stderr).toContain('KRONAUT_INSTANCE_ADMINS');
    await work();
    expect(sent).toMatchObject([{ to: email, subject: sk.first_password_subject({}) }]);
    expect(await setPassword(mailedToken())).toBe(200);
  });

  it('still works after a newer one was mailed, and ends the newer one', async () => {
    const { email } = await newOwner();
    await work();
    // A token counts whole seconds, so two of one second are the same token.
    await setTimeout(1000);
    await resetPassword(commandDeps(), email);
    await work();
    const [older, newer] = sent.map((message) => mailedToken(message));
    expect(older).not.toBe(newer);
    expect(await setPassword(older ?? '')).toBe(200);
    expect(await setPassword(newer ?? '', 'another fresh passphrase')).toBe(400);
  });

  it('is never mailed to an instance admin', async () => {
    const input = { email: 'Admin@Example.test', name: 'Admin', workspace: 'Admin space' };
    const { link } = await createOwner(commandDeps(), { ...input, timezone: 'UTC' });
    await work();
    expect(sent).toEqual([]);
    expect(await jobs()).toEqual([]);
    expect(await setPassword(new URL(link).hash.slice('#token='.length))).toBe(200);
  });

  it('is never mailed to an address that joined the admins after the server started', async () => {
    const email = 'later@example.test';
    const admins = { KRONAUT_INSTANCE_ADMINS: `${ADMIN}, Later@Example.test` };
    const { stdout, stderr } = await runCreate(email, [], admins);
    expect(stdout).toContain('/reset-password#token=');
    expect(stderr).not.toContain('KRONAUT_INSTANCE_ADMINS');
    await work();
    const reset = await resetPassword(commandDeps([email]), ` ${email.toUpperCase()} `);
    expect(reset).toMatchObject({ mailQueued: false });
    await work();
    expect(sent).toEqual([]);
  });

  it('is mailed again by reset-password only while there is no password', async () => {
    const { email } = await newOwner();
    await work();
    expect(await resetPassword(commandDeps(), email)).toMatchObject({ mailQueued: true });
    await work();
    expect(sent.map(({ to }) => to)).toEqual([email, email]);
    expect(await setPassword(mailedToken())).toBe(200);
    expect(await resetPassword(commandDeps(), email)).toMatchObject({ mailQueued: false });
    expect(await jobs()).toEqual([]);
  });

  it('ends quietly without mail, and the printed link works', async () => {
    const { link } = await newOwner();
    await work(null);
    expect(await jobs()).toEqual([]);
    expect(await setPassword(new URL(link).hash.slice('#token='.length))).toBe(200);
  });

  it('waits while publishing is paused', async () => {
    await pause(true);
    try {
      await newOwner();
      await work();
      expect(sent).toEqual([]);
      expect((await jobs()).map((job) => job.wait_minutes)).toEqual([PAUSED_MINUTES]);
    } finally {
      await pause(false);
    }
  });

  it('never leaves the link in the job, the log or a security event (SEC-01)', async () => {
    const { email, userId } = await newOwner();
    const [job] = await jobs();
    expect(Object.keys(job?.payload ?? {}).sort()).toEqual(['notice', 'queuedAt', 'userId']);
    await work();
    const events = await asOwner(sql`
      select kind, detail from security_events where user_id = ${userId}`);
    expect(events.length).toBeGreaterThan(0);
    expect(lines.length).toBeGreaterThan(0);
    const seen = `${JSON.stringify([job, events])}${lines.join('')}`;
    for (const secret of [mailedToken(), 'kro_rst_', email]) expect(seen).not.toContain(secret);
  });
});

import { createDatabase, type Database } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import type { Mailer, MailMessage, SendResult } from '@kronaut/egress/smtp';
import * as cs from '@kronaut/i18n/mail/messages/cs';
import * as en from '@kronaut/i18n/mail/messages/en';
import * as sk from '@kronaut/i18n/mail/messages/sk';
import { runOnce } from 'graphile-worker';
import { type RawBuilder, sql } from 'kysely';
import { pino } from 'pino';
import { Temporal } from 'temporal-polyfill';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  BASE,
  createTestInstance,
  createTestUser,
  loginAs,
  PASSWORD,
  type TestInstance,
} from '../../base/http/testing.ts';
import { installJobQueue, jobLogger } from '../../infrastructure/jobs/job-queue.ts';
import { JOBS } from '../../infrastructure/jobs/jobs.ts';
import {
  deferSecurityNotice,
  enqueueSecurityNotice,
  type SecurityNoticeJob,
} from '../../infrastructure/jobs/security-notice-jobs.ts';
import { issueResetToken } from './one-time-tokens/reset-token.ts';
import { lockAccount } from './second-factor/account.ts';
import { securityNoticeTask } from './security-notice.ts';
import { NEVER_RESTORED } from './testing.ts';

const CLI = { kind: 'cli' } as const;
const CANARY = 'canary-9f3b passphrase';
const WARN = 40;

let test: TestDatabase;
let root: Database;
let db: Database;
let instance: TestInstance;
let people = 0;
let lines: string[] = [];
let sent: MailMessage[] = [];
let results: SendResult[] = [];

const logger = pino({ level: 'debug' }, { write: (line: string) => lines.push(line) });
const mailer: Mailer = {
  async send(message) {
    sent.push(message);
    return results.shift() ?? 'sent';
  },
  close() {},
};

interface Person {
  readonly id: string;
  readonly label: string;
  readonly email: string;
}

interface QueuedNotice {
  readonly payload: SecurityNoticeJob;
  readonly key: string | null;
  readonly queue: string;
  readonly attempts: number;
  readonly max_attempts: number;
  readonly last_error: string | null;
  readonly wait_minutes: number;
}

async function asOwner<T>(query: RawBuilder<T>): Promise<T[]> {
  return await root.withActor(CLI, async (trx) => (await query.execute(trx)).rows);
}

function queued(): Promise<QueuedNotice[]> {
  return asOwner(sql<QueuedNotice>`
    select j.payload, j.key, q.queue_name as queue, j.attempts, j.max_attempts, j.last_error,
           round(extract(epoch from j.run_at - now()) / 60)::int as wait_minutes
      from graphile_worker._private_jobs j
      join graphile_worker._private_tasks t on t.id = j.task_id
      join graphile_worker._private_job_queues q on q.id = j.job_queue_id
     where t.identifier = ${JOBS.securityNotice}
     order by j.id
  `);
}

async function person(locale = 'en'): Promise<Person> {
  const label = `person-${++people}`;
  const id = await createTestUser(db, label);
  await asOwner(sql`update users set ui_locale = ${locale} where id = ${id}`);
  return { id, label, email: `${label}@example.test` };
}

async function change(who: Person, current = PASSWORD, next = CANARY): Promise<number> {
  const { cookie } = await loginAs(instance.app, who.label);
  const response = await instance.app.request(`${BASE}/v1/auth/password/change`, {
    method: 'POST',
    headers: { cookie, origin: BASE, 'content-type': 'application/json' },
    body: JSON.stringify({ currentPassword: current, newPassword: next }),
  });
  return response.status;
}

async function reset({ id }: Person, password = CANARY): Promise<number> {
  const user = await db.withActor({ kind: 'user', id }, (trx) =>
    lockAccount(trx, id, 'kronaut.example.test'),
  );
  const token = issueResetToken(instance.deps.keys.reset, {
    userId: id,
    passwordHash: user?.passwordHash ?? null,
    restored: NEVER_RESTORED,
    now: Temporal.Now.instant(),
  });
  const response = await instance.app.request(`${BASE}/v1/auth/password`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ token, password }),
  });
  return response.status;
}

async function settled(): Promise<{ due: boolean }> {
  return await vi.waitFor(async () => {
    const [state] = await asOwner(sql<{ locked: boolean; due: boolean }>`
      select exists (select from graphile_worker._private_jobs where locked_at is not null)
          or exists (select from graphile_worker._private_job_queues where locked_at is not null)
             as locked,
             exists (select from graphile_worker._private_jobs
                      where run_at <= now() and attempts < max_attempts) as due
    `);
    if (state === undefined || state.locked) throw new Error('the job queue is still locked');
    return state;
  });
}

async function work(using: Mailer | null = mailer): Promise<void> {
  const firstPassword = {
    resetKey: instance.deps.keys.reset,
    publicUrl: new URL(BASE),
    instanceAdmins: [],
  };
  const taskList = {
    [JOBS.securityNotice]: securityNoticeTask({ db, mailer: using, logger, firstPassword }),
  };
  let due = true;
  // runOnce returns before graphile-worker has written the job's end and freed its queue
  while (due) {
    await runOnce({
      connectionString: test.appUrl,
      logger: jobLogger(logger),
      noHandleSignals: true,
      taskList,
    });
    ({ due } = await settled());
  }
}

function notice(who: Person, ageHours = 0): SecurityNoticeJob {
  const queuedAt = Temporal.Now.instant().subtract({ minutes: Math.round(ageHours * 60) });
  return { userId: who.id, notice: 'password_changed', queuedAt: queuedAt.toString() };
}

function enqueue(job: SecurityNoticeJob): Promise<void> {
  return db.withActor({ kind: 'user', id: job.userId }, (trx) => enqueueSecurityNotice(trx, job));
}

async function pause(paused: boolean): Promise<void> {
  await asOwner(sql`
    insert into instance_state (instance_id, publishing_paused, paused_reason)
    values (gen_random_uuid(), ${paused}, ${paused ? 'operator' : null})
    on conflict (singleton) do update
      set publishing_paused = excluded.publishing_paused, paused_reason = excluded.paused_reason
  `);
}

function makeDue(): Promise<unknown> {
  return asOwner(sql`update graphile_worker._private_jobs set run_at = now()`);
}

function warnings(): Record<string, unknown>[] {
  return lines
    .map((line) => JSON.parse(line) as Record<string, unknown>)
    .filter((line) => line.level === WARN)
    .map(({ userId, msg }) => ({ userId, msg }));
}

beforeAll(async () => {
  test = await startTestDatabase();
  root = createDatabase({ connectionString: test.ownerUrl });
  db = createDatabase({ connectionString: test.appUrl });
  await installJobQueue(test.ownerUrl, root);
  instance = createTestInstance({ db, logger });
});

beforeEach(async () => {
  await asOwner(sql`delete from graphile_worker._private_jobs`);
  lines = [];
  sent = [];
  results = [];
});

afterAll(async () => {
  await root?.destroy();
  await db?.destroy();
  await test?.stop();
});

describe('what sends a password notice (AUTH-05)', () => {
  it.each([
    ['en', en],
    ['sk', sk],
    ['cs', cs],
  ])('mails a change in the app once, in %s', async (locale, messages) => {
    const who = await person(locale);
    expect(await change(who)).toBe(204);
    await work();
    expect(sent).toHaveLength(1);
    expect(sent[0]?.to).toBe(who.email);
    expect(sent[0]?.subject).toBe(messages.password_notice_subject({}));
    expect(sent[0]?.text).toContain(messages.password_notice_body({}));
    expect(sent[0]?.text).toContain(messages.password_notice_unexpected({}));
    expect(sent[0]?.text).not.toMatch(/https?:|@|#/);
    expect(await queued()).toEqual([]);
  });

  it('mails a reset that replaces a password once', async () => {
    const who = await person('sk');
    expect(await reset(who)).toBe(200);
    await work();
    expect(sent.map(({ to, subject }) => ({ to, subject }))).toEqual([
      { to: who.email, subject: sk.password_notice_subject({}) },
    ]);
  });

  it('stays silent for the first password of an account', async () => {
    const who = await person();
    await asOwner(sql`update users set password_hash = null where id = ${who.id}`);
    expect(await reset(who)).toBe(200);
    expect(await queued()).toEqual([]);
  });

  it('stays silent when a change or a reset is refused', async () => {
    const who = await person();
    expect(await change(who, 'not the right password')).toBe(422);
    expect(await change(who, PASSWORD, 'short')).toBe(422);
    expect(await reset(who, 'short')).toBe(422);
    expect(await queued()).toEqual([]);
  });

  it('mails once for two changes while the first notice still waits', async () => {
    const who = await person();
    expect(await reset(who)).toBe(200);
    expect(await reset(who, 'another fresh passphrase')).toBe(200);
    expect(await queued()).toHaveLength(1);
    await work();
    expect(sent).toHaveLength(1);
  });
});

describe('what a notice about codes says (AUTH-06)', () => {
  it.each([
    ['en', en],
    ['sk', sk],
    ['cs', cs],
  ])(
    'mails wrong codes, switched-off codes and a cleared factor apart, in %s',
    async (locale, messages) => {
      const who = await person(locale);
      await enqueue({ ...notice(who), notice: 'wrong_codes' });
      await enqueue({ ...notice(who), notice: 'codes_switched_off' });
      await enqueue({ ...notice(who), notice: 'second_factor_cleared' });
      await enqueue(notice(who));
      expect(await queued()).toHaveLength(4);
      await work();
      expect(sent.map(({ to }) => to)).toEqual(Array(4).fill(who.email));
      expect(sent.map(({ subject }) => subject).sort()).toEqual(
        [
          messages.wrong_codes_notice_subject({}),
          messages.codes_off_notice_subject({}),
          messages.factor_cleared_notice_subject({}),
          messages.password_notice_subject({}),
        ].sort(),
      );
      for (const { text } of sent) expect(text).not.toMatch(/https?:|@|#/);
      const off = sent.find(({ subject }) => subject === messages.codes_off_notice_subject({}));
      expect(off?.text).toContain(messages.codes_off_notice_unexpected({}));
      expect(off?.text).not.toContain(messages.wrong_codes_notice_unexpected({}));
      const cleared = sent.find(
        ({ subject }) => subject === messages.factor_cleared_notice_subject({}),
      );
      expect(cleared?.text).toContain(messages.factor_cleared_notice_unexpected({}));
    },
  );

  it.each([
    ['en', en],
    ['sk', sk],
    ['cs', cs],
  ])('mails a new and a removed passkey apart, in %s (AUTH-07)', async (locale, messages) => {
    const who = await person(locale);
    await enqueue({ ...notice(who), notice: 'passkey_added' });
    await enqueue({ ...notice(who), notice: 'passkey_removed' });
    await work();
    const textOf = (wanted: string) => sent.find(({ subject }) => subject === wanted)?.text;
    const added = textOf(messages.passkey_added_notice_subject({}));
    expect(added).toContain(messages.passkey_added_notice_body({}));
    expect(added).toContain(messages.passkey_added_notice_unexpected({}));
    const removed = textOf(messages.passkey_removed_notice_subject({}));
    expect(removed).toContain(messages.passkey_removed_notice_body({}));
    expect(removed).toContain(messages.passkey_removed_notice_unexpected({}));
    for (const { text } of sent) expect(text).not.toMatch(/https?:|@|#/);
  });

  it.each([
    ['en', en],
    ['sk', sk],
    ['cs', cs],
  ])(
    'tells the last second factor from one beside another, in %s (AUTH-07)',
    async (locale, messages) => {
      const who = await person(locale);
      const bodies = {
        second_factor_removed: messages.factor_removed_notice_body({}),
        app_removed: messages.app_removed_notice_body({}),
        last_passkey_removed: messages.last_passkey_removed_notice_body({}),
        app_added: messages.app_added_notice_body({}),
        first_passkey_added: messages.first_passkey_notice_body({}),
        passkey_added: messages.passkey_added_notice_body({}),
      } as const;
      for (const kind of [
        'second_factor_removed',
        'app_removed',
        'last_passkey_removed',
        'app_added',
        'first_passkey_added',
        'passkey_added',
      ] as const) {
        sent = [];
        await enqueue({ ...notice(who), notice: kind });
        await work();
        expect(sent.map(({ text }) => text)).toEqual([expect.stringContaining(bodies[kind])]);
      }
    },
  );
});

describe('what becomes of a notice (AUTH-05)', () => {
  it('ends quietly when mail is not set up, and both changes still work', async () => {
    const who = await person();
    expect(await change(who)).toBe(204);
    expect(await reset(who, 'another fresh passphrase')).toBe(200);
    await work(null);
    expect(await queued()).toEqual([]);
    expect(warnings()).toEqual([]);
  });

  it('tries again after a temporary mail error', async () => {
    const who = await person();
    await enqueue(notice(who));
    results = ['transient'];
    await work();
    const [job] = await queued();
    expect(job).toMatchObject({ attempts: 1, max_attempts: 10 });
    expect(job?.last_error).toContain('waiting for a retry');
    await makeDue();
    await work();
    expect(sent).toHaveLength(2);
    expect(await queued()).toEqual([]);
  });

  it('gives up with a warning after the last attempt', async () => {
    const who = await person();
    await enqueue(notice(who));
    await asOwner(sql`update graphile_worker._private_jobs set attempts = max_attempts - 1`);
    results = ['transient'];
    await work();
    expect(await queued()).toEqual([]);
    expect(warnings()).toEqual([
      { userId: who.id, msg: 'security notice gave up after repeated transient failures' },
    ]);
  });

  it('does not try a refused recipient again', async () => {
    const who = await person();
    await enqueue(notice(who));
    results = ['rejected'];
    await work();
    expect(sent).toHaveLength(1);
    expect(await queued()).toEqual([]);
    expect(warnings()).toEqual([{ userId: who.id, msg: 'security notice rejected' }]);
    expect(lines.join('')).not.toContain(who.email);
  });

  it('ends for an erased account', async () => {
    const who = await person();
    await enqueue(notice(who));
    await asOwner(sql`
      update users set email = null, email_normalized = null, erased_at = now() where id = ${who.id}
    `);
    await work();
    expect(sent).toEqual([]);
    expect(await queued()).toEqual([]);
  });

  it('expires after 24 hours with a warning', async () => {
    const [fresh, stale] = [await person(), await person()];
    await enqueue(notice(fresh, 23.9));
    await enqueue(notice(stale, 24));
    await work();
    expect(sent.map((message) => message.to)).toEqual([fresh.email]);
    expect(await queued()).toEqual([]);
    expect(warnings()).toEqual([
      { userId: stale.id, msg: 'security notice expired before it could be sent' },
    ]);
  });
});

describe('a notice on a paused instance (AUTH-05)', () => {
  beforeEach(() => pause(true));
  afterAll(() => pause(false));

  it('waits 15 minutes at a time without using an attempt, then goes out', async () => {
    const who = await person();
    const job = notice(who, 1);
    await enqueue(job);
    await work();
    expect(sent).toEqual([]);
    const deferred = {
      payload: job,
      key: null,
      queue: 'security-notice',
      attempts: 0,
      max_attempts: 10,
      wait_minutes: 15,
    };
    expect(await queued()).toMatchObject([deferred]);
    await makeDue();
    await work();
    expect(await queued()).toMatchObject([deferred]);
    await pause(false);
    await makeDue();
    await work();
    expect(sent.map((message) => message.to)).toEqual([who.email]);
    expect(await queued()).toEqual([]);
  });

  it('never replaces a newer notice when it is deferred', async () => {
    const who = await person();
    const [older, newer] = [notice(who, 2), notice(who)];
    await enqueue(newer);
    await db.withActor({ kind: 'system' }, (trx) =>
      deferSecurityNotice(trx, older, Temporal.Now.instant()),
    );
    expect((await queued()).map(({ payload }) => payload)).toEqual([newer, older]);
  });

  it('expires while the pause goes on', async () => {
    const who = await person();
    await enqueue(notice(who, 25));
    await work();
    expect(sent).toEqual([]);
    expect(await queued()).toEqual([]);
    expect(warnings()).toHaveLength(1);
  });
});

describe('what a notice gives away (SEC-01)', () => {
  it('keeps the password and the email out of the job and the log', async () => {
    const who = await person();
    expect(await change(who)).toBe(204);
    const [job] = await queued();
    expect(Object.keys(job?.payload ?? {}).sort()).toEqual(['notice', 'queuedAt', 'userId']);
    results = ['transient'];
    await work();
    const failed = await queued();
    expect(failed[0]?.last_error).toContain('waiting for a retry');
    const seen = `${JSON.stringify([job, failed])}${lines.join('')}`;
    expect(lines.length).toBeGreaterThan(0);
    for (const secret of [PASSWORD, CANARY, who.email]) expect(seen).not.toContain(secret);
  });
});

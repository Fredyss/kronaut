import { createDatabase, type Database } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import type { Mailer, MailMessage, SendResult } from '@kronaut/egress/smtp';
import * as cs from '@kronaut/i18n/mail/messages/cs';
import * as en from '@kronaut/i18n/mail/messages/en';
import * as sk from '@kronaut/i18n/mail/messages/sk';
import type { JobHelpers } from 'graphile-worker';
import { type RawBuilder, sql } from 'kysely';
import { pino } from 'pino';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createTestUser, provisionTestWorkspace } from '../../base/http/testing.ts';
import { installJobQueue } from '../../infrastructure/jobs/job-queue.ts';
import { workspaceNoticeTask } from './workspace-notice.ts';

const PUBLIC = 'https://kronaut.example.test';

let test: TestDatabase;
let owner: Database;
let db: Database;
let userId: string;
let workspaceId: string;
let exportId: string;
let count = 0;
let sent: MailMessage[] = [];
let result: SendResult = 'sent';
let lines: string[] = [];

const logger = pino({ level: 'info' }, { write: (line: string) => lines.push(line) });
const mailer: Mailer = {
  async send(message) {
    sent.push(message);
    return result;
  },
  close() {},
};

async function query<T>(statement: RawBuilder<T>): Promise<T[]> {
  return await owner.withActor({ kind: 'cli' }, async (trx) => (await statement.execute(trx)).rows);
}

beforeAll(async () => {
  test = await startTestDatabase();
  owner = createDatabase({ connectionString: test.ownerUrl });
  db = createDatabase({ connectionString: test.appUrl });
  await installJobQueue(test.ownerUrl, owner);
  await query(sql`insert into instance_state (instance_id) values (gen_random_uuid())`);
});

afterAll(async () => {
  await owner?.destroy();
  await db?.destroy();
  await test?.stop();
});

beforeEach(async () => {
  sent = [];
  lines = [];
  result = 'sent';
  const label = `notice-${++count}`;
  userId = await createTestUser(db, label);
  workspaceId = await provisionTestWorkspace(db, userId, label);
  const [made] = await query(sql<{ id: string }>`
    insert into workspace_exports (workspace_id, requested_by_user_id, state, bytes, finished_at,
                                   expires_at)
    values (${workspaceId}, ${userId}, 'ready', 1, now(), now() + interval '3 days')
    returning id`);
  exportId = made?.id ?? '';
  await query(sql`update instance_state set publishing_paused = false, paused_reason = null`);
  await query(sql`delete from graphile_worker._private_jobs`);
});

function run(attempts = 1, email: { mailer: Mailer; publicBaseUrl: string } | null = null) {
  const task = workspaceNoticeTask({
    db,
    email: email ?? { mailer, publicBaseUrl: PUBLIC },
    logger,
  });
  const helpers = { job: { attempts, max_attempts: 10 } } as unknown as JobHelpers;
  return Promise.resolve(task({ workspaceId, userId, notice: 'export_ready', exportId }, helpers));
}

describe('the notice about a deletion', () => {
  const notice = () =>
    Promise.resolve(
      workspaceNoticeTask({ db, email: { mailer, publicBaseUrl: PUBLIC }, logger })(
        { workspaceId, userId, notice: 'deletion_requested' },
        { job: { attempts: 1, max_attempts: 10 } } as unknown as JobHelpers,
      ),
    );

  it.each([
    ['en', en, 'January 9, 2027 at 12:30 AM'],
    ['sk', sk, '9. januára 2027 o 0:30'],
    ['cs', cs, '9. ledna 2027 v 0:30'],
  ] as const)('says until when it can be undone (%s)', async (locale, text, date) => {
    await query(sql`update users set ui_locale = ${locale} where id = ${userId}`);
    await owner.withActor({ kind: 'cli' }, async (trx) => {
      await sql`set local session_replication_role = replica`.execute(trx);
      await sql`update workspaces set deletion_requested_at = '2027-01-01T23:30:00Z'
                 where id = ${workspaceId}`.execute(trx);
    });
    await notice();
    const workspace = `notice-${count}`;
    expect(sent).toHaveLength(1);
    expect(sent[0]?.subject).toBe(text.deletion_requested_subject({ workspace }));
    expect(sent[0]?.text).toContain(date);
    expect(sent[0]?.text).toContain(`${PUBLIC}/settings/account`);
  });

  it('is not sent once the deletion is undone', async () => {
    await notice();
    expect(sent).toEqual([]);
  });
});

describe('the notice about a ready export', () => {
  it.each([
    ['en', en],
    ['sk', sk],
    ['cs', cs],
  ] as const)('is written in the language of the owner (%s)', async (locale, text) => {
    await query(sql`update users set ui_locale = ${locale} where id = ${userId}`);
    await run();
    const workspace = `notice-${count}`;
    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({
      to: `notice-${count}@example.test`,
      subject: text.export_ready_subject({ workspace }),
    });
    expect(sent[0]?.text).toContain(text.export_ready_body({ workspace }));
    expect(sent[0]?.text).toContain(`${PUBLIC}/settings/workspace-data`);
    expect(sent[0]?.text).not.toContain('/exports/');
  });

  it.each([
    ['is no owner any more', sql`update memberships set role = 'admin'`],
    ['has left', sql`delete from memberships`],
    [
      'has no address',
      sql`update users set email = null, email_normalized = null, erased_at = now()`,
    ],
    ['finds no export', sql`delete from workspace_exports`],
  ])('is not sent when its reader %s', async (_, change) => {
    await owner.withActor({ kind: 'cli' }, async (trx) => {
      await sql`set local session_replication_role = replica`.execute(trx);
      await change.execute(trx);
    });
    await run();
    expect(sent).toEqual([]);
  });

  it.each([
    ['en', en],
    ['sk', sk],
    ['cs', cs],
  ] as const)('says so when the file is already gone (%s)', async (locale, text) => {
    await query(sql`update users set ui_locale = ${locale} where id = ${userId}`);
    const workspace = `notice-${count}`;
    for (const change of [
      sql`update workspace_exports set expires_at = now() where id = ${exportId}`,
      sql`update workspace_exports set state = 'expired' where id = ${exportId}`,
    ]) {
      await query(change);
      await run();
      expect(sent.at(-1)?.subject).toBe(text.export_gone_subject({ workspace }));
      expect(sent.at(-1)?.text).toContain(text.export_gone_body({ workspace }));
      expect(sent.at(-1)?.text).toContain(`${PUBLIC}/settings/workspace-data`);
    }
    expect(sent).toHaveLength(2);
  });

  it('waits while publishing is paused', async () => {
    await query(
      sql`update instance_state set publishing_paused = true, paused_reason = 'operator'`,
    );
    await run();
    expect(sent).toEqual([]);
    const jobs = await query(sql<{ minutes: number; payload: unknown }>`
      select round(extract(epoch from run_at - now()) / 60)::int as minutes, payload
        from graphile_worker._private_jobs`);
    expect(jobs).toEqual([
      { minutes: 15, payload: { workspaceId, userId, notice: 'export_ready', exportId } },
    ]);
  });

  it('is tried again after a passing failure, and given up with a log line', async () => {
    result = 'transient';
    await expect(run(1)).rejects.toThrow('waiting for a retry');
    await run(10);
    expect(lines.join()).toContain('workspace notice was not sent');
    expect(lines.join()).not.toContain('@example.test');
  });

  it('ends quietly without mail set up, or with a payload it cannot read', async () => {
    const task = workspaceNoticeTask({ db, email: null, logger });
    await task({ workspaceId, userId, notice: 'export_ready', exportId }, {} as JobHelpers);
    expect(lines).toEqual([]);
    await task({ workspaceId }, {} as JobHelpers);
    expect(lines.join()).toContain('payload is invalid');
  });
});

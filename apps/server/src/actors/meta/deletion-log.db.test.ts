import { execFile } from 'node:child_process';
import { randomBytes, randomUUID } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { encodePublicId } from '@kronaut/core';
import { createKeyring } from '@kronaut/credentials';
import { createDatabase, type Database } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { pino } from 'pino';
import { afterAll, beforeAll, beforeEach, describe, expect, it, onTestFinished } from 'vitest';
import { RECONNECTED } from '../../access/channels/retention-rules.ts';
import type { BrokerClient } from '../../base/broker/client.ts';
import { createTestUser, provisionTestWorkspace } from '../../base/http/testing.ts';
import { type DeletionLog, deletionLogIn } from '../../infrastructure/deletion-log/log.ts';
import { readLog } from '../../infrastructure/deletion-log/read.ts';
import { installJobQueue } from '../../infrastructure/jobs/job-queue.ts';
import { startTestBroker, type TestBroker } from '../../testing/broker.ts';
import { registerSecretApp } from '../cli/provider-apps.ts';
import { emptyChannel, logEmptied } from './emptied-channels.ts';
import { runMetaLifecycle } from './lifecycle.ts';
import { reconnectAccount, seedAccount } from './testing.ts';

const SYSTEM = { kind: 'system' } as const;
const CLI_PATH = `${import.meta.dirname}/../../cli.ts`;
const BACK = 'Channels that are back';
const logger = pino({ level: 'silent' });

let test: TestDatabase;
let db: Database;
let root: Database;
let operator: Database;
let broker: TestBroker;
let log: DeletionLog;
let workspaceId: string;
let appIds: Record<'facebook' | 'threads' | 'youtube', string>;
let count = 0;

beforeAll(async () => {
  test = await startTestDatabase();
  db = createDatabase({ connectionString: test.appUrl });
  root = createDatabase({ connectionString: test.ownerUrl });
  operator = createDatabase({ connectionString: test.operatorUrl });
  await installJobQueue(test.ownerUrl, root);
  const keyring = createKeyring(new Map([[1, randomBytes(32)]]));
  const commands = { db: operator, keyring, logger };
  appIds = {
    facebook: await registerSecretApp(commands, 'facebook', 'fb', 'fb-secret'),
    threads: await registerSecretApp(commands, 'threads', 'th', 'th-secret'),
    youtube: await registerSecretApp(commands, 'youtube', 'yt', 'yt-secret'),
  };
  broker = startTestBroker(test.brokerUrl, { keyring });
  const userId = await createTestUser(db, 'meta-log');
  workspaceId = await provisionTestWorkspace(db, userId, 'meta-log');
  await root.withActor(SYSTEM, (trx) =>
    sql`insert into instance_state (instance_id) values (${randomUUID()})`.execute(trx),
  );
});

afterAll(async () => {
  await broker?.stop();
  await Promise.all([db?.destroy(), root?.destroy(), operator?.destroy()]);
  await test?.stop();
});

beforeEach(async () => {
  log = deletionLogIn(await mkdtemp(join(tmpdir(), 'kronaut-meta-')), logger);
  return () => rm(dirname(log.path), { recursive: true, force: true });
});

interface Seeded {
  readonly id: string;
  readonly subjectId: string;
}

async function channel(
  provider: 'facebook' | 'threads' = 'facebook',
  known = true,
): Promise<Seeded> {
  const label = `c${++count}`;
  const subjectId = `person-${label}`;
  const id = await seedAccount(root, workspaceId, {
    label,
    provider,
    appId: appIds[provider],
    accountId: known ? `account-${label}` : subjectId,
    subjectId: known ? subjectId : null,
  });
  return { id, subjectId };
}

function newCode(): string {
  return [...randomBytes(20)].map((byte) => 'ABCDEFGH'[byte & 7]).join('');
}

async function askedByMeta(
  { subjectId }: Seeded,
  kind: 'deletion' | 'deauthorize' = 'deletion',
): Promise<string> {
  const id = randomUUID();
  await db.withActor(SYSTEM, (trx) =>
    trx
      .insertInto('meta_lifecycle_requests')
      .values({
        id,
        provider: 'facebook',
        kind,
        subject_id: subjectId,
        request_hash: randomBytes(32),
        subject_hmac: randomBytes(32),
        confirmation_code: kind === 'deletion' ? newCode() : null,
      })
      .execute(),
  );
  return id;
}

async function queued(task: string): Promise<Record<string, string>[]> {
  const { rows } = await root.withActor(SYSTEM, (trx) =>
    sql<{ payload: Record<string, string> }>`
      select j.payload from graphile_worker._private_jobs j
        join graphile_worker._private_tasks t on t.id = j.task_id
       where t.identifier = ${task} order by j.id`.execute(trx),
  );
  return rows.map(({ payload }) => payload);
}

async function waitsFor(requestId: string): Promise<number> {
  const { rows } = await root.withActor(SYSTEM, (trx) =>
    sql<{ seconds: number }>`
      select extract(epoch from run_at - now())::float8 as seconds from graphile_worker._private_jobs
       where key = ${`emptied:${requestId}`}`.execute(trx),
  );
  return rows[0]?.seconds ?? Number.NaN;
}

// The request as the worker handles it, and the log's own job after it.
async function handle(requestId: string): Promise<number | null> {
  const matched = await runMetaLifecycle({ db, broker: broker.client, logger }, requestId);
  if ((await queued('emptied_log')).some((job) => job.requestId === requestId)) {
    await logEmptied({ db, log, logger }, requestId);
  }
  return matched;
}

async function statusOf(id: string): Promise<string | undefined> {
  const row = await root.withActor(SYSTEM, (trx) =>
    trx.selectFrom('social_accounts').select('status').where('id', '=', id).executeTakeFirst(),
  );
  return row?.status;
}

function deletedRow(id: string) {
  return root.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('audit_events')
      .select(['occurred_at as at', 'actor_kind', 'surface'])
      .where('resource_id', '=', id)
      .where('action', '=', 'channel.data_deleted')
      .executeTakeFirstOrThrow(),
  );
}

// What the log knows and the database does not, as after a restore.
function deletedAfterTheBackup(...channelIds: string[]): Promise<void> {
  const deletedAt = new Date().toISOString();
  const entry = { workspaceId, requestId: randomUUID(), deletedAt, channelIds };
  return log.note({ kind: 'channel.data_deleted', ...entry });
}

const daysAgo = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString();

async function deletedDaysAgo(id: string, ...days: number[]): Promise<void> {
  for (const day of days) {
    const entry = { workspaceId, requestId: randomUUID(), deletedAt: daysAgo(day) };
    await log.note({ kind: 'channel.data_deleted', ...entry, channelIds: [id] });
  }
}

async function connectedAgain({ id }: Seeded): Promise<void> {
  await root.withActor(SYSTEM, (trx) =>
    trx
      .insertInto('audit_events')
      .values({
        workspace_id: workspaceId,
        actor_kind: 'user',
        actor_id: randomUUID(),
        surface: 'ui',
        action: RECONNECTED,
        resource_kind: 'social_account',
        resource_id: id,
        outcome: 'ok',
        correlation_id: randomUUID(),
      })
      .execute(),
  );
}

function kronaut(...args: string[]): Promise<{ code: number; out: string; err: string }> {
  const env = {
    PATH: process.env.PATH ?? '',
    LANG: 'C',
    TZ: 'UTC',
    KRONAUT_DATA_DIR: dirname(log.path),
    KRONAUT_DATABASE_URL: test.appUrl,
    KRONAUT_OPERATOR_DATABASE_URL: test.operatorUrl,
    KRONAUT_SECRET: randomBytes(32).toString('base64'),
  };
  return new Promise((resolve) => {
    execFile(process.execPath, [CLI_PATH, ...args], { env }, (error, out, err) => {
      const code = error === null ? 0 : typeof error.code === 'number' ? error.code : -1;
      resolve({ code, out, err });
    });
  });
}

const list = async () => (await kronaut('deletions', 'list')).out;
const commandFor = (id: string) => `kronaut channel delete-data ${workspaceId} ${id}`;

describe('the deletion log and Meta', () => {
  it('writes down which channels a request emptied, by id only', async () => {
    const mine = await channel();
    const requestId = await askedByMeta(mine);
    expect(await handle(requestId)).toBe(1);
    const { entries } = await readLog([log.path]);
    expect(entries).toEqual([
      {
        id: expect.any(String),
        at: expect.any(String),
        kind: 'channel.data_deleted',
        workspaceId,
        requestId,
        deletedAt: (await deletedRow(mine.id)).at.toISOString(),
        channelIds: [mine.id],
        confirmed: true,
      },
    ]);
  });

  it('writes nothing when no channel matches, or when the app is only removed', async () => {
    const mine = await channel();
    await handle(await askedByMeta({ id: '', subjectId: 'nobody' }));
    await handle(await askedByMeta(mine, 'deauthorize'));
    await log.ensure();
    expect((await readLog([log.path])).entries).toEqual([]);
  });

  it('writes the line of a closed workspace too, which can still be opened again', async () => {
    const mine = await channel();
    const close = async (closed: boolean) => {
      await root.withActor(SYSTEM, (trx) =>
        sql`update workspaces set deletion_requested_at = case when ${closed}::boolean then now() end
             where id = ${workspaceId}`.execute(trx),
      );
    };
    await close(true);
    onTestFinished(() => close(false));
    await handle(await askedByMeta(mine));
    expect((await readLog([log.path])).entries).toMatchObject([{ channelIds: [mine.id] }]);
  });

  it('queues the line when the broker emptied a channel and its answer was lost', async () => {
    const mine = await channel();
    const requestId = await askedByMeta(mine);
    const lost: BrokerClient = {
      call: async (name, input) => {
        await broker.client.call(name, input);
        return { kind: 'unknown' };
      },
    };
    await expect(runMetaLifecycle({ db, broker: lost, logger }, requestId)).rejects.toThrow();
    expect(await statusOf(mine.id)).toBe('disconnected');
    expect(await waitsFor(requestId)).toBeGreaterThan(50);
    const job = { requestId: randomUUID(), workspaceId, accountId: mine.id };
    await expect(emptyChannel({ db, broker: lost }, job)).rejects.toThrow();
    expect(await waitsFor(job.requestId)).toBeGreaterThan(50);
    await emptyChannel({ db, broker: broker.client }, job);
    expect(await waitsFor(job.requestId), 'an answer replaces the wait').toBeLessThan(1);
  });

  it('writes down what was emptied while another workspace keeps failing', async () => {
    const mine = await channel();
    const requestId = await askedByMeta(mine);
    const broken = await provisionTestWorkspace(db, await createTestUser(db, 'broken'), 'broken');
    const failing: BrokerClient = {
      call: async (name, input) =>
        'workspaceId' in input && input.workspaceId === broken
          ? { kind: 'unknown' }
          : await broker.client.call(name, input),
    };
    const run = runMetaLifecycle({ db, broker: failing, logger }, requestId);
    await expect(run).rejects.toThrow('1 workspaces');
    expect(await queued('emptied_log')).toContainEqual({ requestId });
    await logEmptied({ db, log, logger }, requestId);
    expect((await readLog([log.path])).entries).toMatchObject([{ channelIds: [mine.id] }]);
  });

  it('finishes the request without the log, and writes the line once that works again', async () => {
    const mine = await channel();
    const requestId = await askedByMeta(mine);
    await runMetaLifecycle({ db, broker: broker.client, logger }, requestId);
    const broken: DeletionLog = { ...log, note: () => Promise.reject(new Error('disk full')) };
    await expect(logEmptied({ db, log: broken, logger }, requestId)).rejects.toThrow(
      'the lines of 1 workspaces',
    );
    const row = await db.withActor(SYSTEM, (trx) =>
      trx
        .selectFrom('meta_lifecycle_requests')
        .select(['subject_id', 'completed_at'])
        .where('id', '=', requestId)
        .executeTakeFirstOrThrow(),
    );
    expect(row).toEqual({ subject_id: null, completed_at: expect.any(Date) });
    await logEmptied({ db, log, logger }, requestId);
    expect((await readLog([log.path])).entries).toMatchObject([{ requestId }]);
  });
});

describe('kronaut deletions list', () => {
  it('leaves out a channel whose deletion the database knows, also once it is connected again', async () => {
    const mine = await channel();
    await handle(await askedByMeta(mine));
    expect(await list()).not.toContain(BACK);
    await reconnectAccount(root, mine.id, mine.subjectId);
    expect(await list()).not.toContain(BACK);
  });

  it('leaves out a channel that was empty already in the backup', async () => {
    const mine = await channel();
    await handle(await askedByMeta(mine));
    await deletedAfterTheBackup(mine.id);
    expect(await list()).not.toContain(BACK);
  });

  it('names a channel that is back once, and leaves out one that is gone', async () => {
    const mine = await channel();
    await deletedAfterTheBackup(mine.id, randomUUID());
    await deletedAfterTheBackup(mine.id);
    const out = await list();
    expect(out).toContain(BACK);
    expect(out).toContain(`${mine.id} (facebook) in ${workspaceId}, deleted on`);
    expect(out.split(`${commandFor(mine.id)}\n`)).toHaveLength(2);
    expect(out.match(/channel delete-data/g)).toHaveLength(1);
  });

  it('shows the latest of two deletions of one channel, in whichever order they were written', async () => {
    const [first, second] = [await channel(), await channel()];
    const day = new Intl.DateTimeFormat('en', { dateStyle: 'long', timeZone: 'UTC' });
    const shown = day.format(new Date(daysAgo(3)));
    await deletedDaysAgo(first.id, 30, 3);
    await deletedDaysAgo(second.id, 3, 30);
    const out = await list();
    for (const { id } of [first, second]) {
      expect(out).toContain(`${id} (facebook) in ${workspaceId}, deleted on ${shown}`);
    }
  });

  it('marks a deletion older than the audit log, which may have forgotten it', async () => {
    const [old, recent] = [await channel(), await channel()];
    await deletedDaysAgo(old.id, 401);
    await deletedDaysAgo(recent.id, 399, 402);
    const out = await list();
    expect(out).toMatch(new RegExp(`${old.id} .*so long ago that the database may have forgotten`));
    expect(out).toContain(`${commandFor(old.id)}  # unconfirmed, check first`);
    expect(out).not.toMatch(new RegExp(`${recent.id} .*so long ago`));
    expect(out).toContain(`${commandFor(recent.id)}\n`);
  });
});

describe('kronaut deletions list, for a channel connected again after the restore', () => {
  it('asks to check first, and says that the command removes the new connection', async () => {
    const [mine, before] = [await channel(), await channel()];
    await deletedDaysAgo(mine.id, 5);
    await connectedAgain(mine);
    await connectedAgain(before);
    await deletedDaysAgo(before.id, 0);
    const out = await list();
    expect(out).toMatch(
      new RegExp(`${mine.id} .*connected again since: .*from the backup may still be`),
    );
    expect(out).toContain(`${commandFor(mine.id)}  # unconfirmed, check first`);
    expect(out).not.toMatch(new RegExp(`${before.id} .*connected again since`));
    expect(out).toContain(`${commandFor(before.id)}\n`);
  });

  it('goes by the latest deletion, and says too when that is older than the audit log', async () => {
    const [again, old] = [await channel(), await channel()];
    await connectedAgain(again);
    await deletedDaysAgo(again.id, 9, 0);
    await deletedDaysAgo(old.id, 401);
    await connectedAgain(old);
    const out = await list();
    expect(out).toContain(`${commandFor(again.id)}\n`);
    expect(out).toMatch(new RegExp(`${old.id} .*connected again since: .*deleted so long ago`));
    expect(out).toContain(`${commandFor(old.id)}  # unconfirmed, check first`);
  });
});

describe('kronaut channel delete-data', () => {
  it('empties the named channel again and no other of the same person', async () => {
    const mine = await channel();
    const sibling = await seedAccount(root, workspaceId, {
      label: `sibling${count}`,
      provider: 'facebook',
      appId: appIds.facebook,
      accountId: `sibling-${count}`,
      subjectId: mine.subjectId,
    });
    await deletedAfterTheBackup(mine.id);
    const forMine = async () =>
      (await queued('empty_channel')).filter((job) => job.accountId === mine.id);
    const ids = [
      encodePublicId('workspace', workspaceId),
      encodePublicId('socialAccount', mine.id),
    ];
    const plan = await kronaut('channel', 'delete-data', ...ids);
    expect(plan).toMatchObject({ code: 0, err: '' });
    expect(plan.out).toContain('Add --yes to do it');
    expect(await forMine()).toEqual([]);

    const done = await kronaut('channel', 'delete-data', workspaceId, mine.id, '--yes');
    expect(done).toMatchObject({ code: 0, err: '' });
    const [job] = await forMine();
    const requestId = job?.requestId ?? '';
    const again = { requestId, workspaceId, accountId: mine.id };
    await emptyChannel({ db, broker: broker.client }, again);
    expect(await statusOf(mine.id)).toBe('disconnected');
    expect(await statusOf(sibling)).toBe('active');
    expect(await deletedRow(mine.id)).toMatchObject({ actor_kind: 'cli', surface: 'cli' });
    expect(await queued('emptied_log')).toContainEqual({ requestId });
    await logEmptied({ db, log, logger }, requestId);
    expect((await readLog([log.path])).entries.at(-1)).toMatchObject({ channelIds: [mine.id] });
    expect(await list()).not.toContain(BACK);

    await reconnectAccount(root, mine.id, mine.subjectId);
    await emptyChannel({ db, broker: broker.client }, again);
    expect(await statusOf(mine.id), 'a second run of the same job').toBe('active');
    expect(await list(), 'the database knows a later deletion').not.toContain(BACK);
  });

  it('works for a channel without a person, which no request from Meta would find', async () => {
    const mine = await channel('facebook', false);
    const job = { requestId: randomUUID(), workspaceId, accountId: mine.id };
    await emptyChannel({ db, broker: broker.client }, job);
    expect(await statusOf(mine.id)).toBe('disconnected');
  });

  it('refuses what it cannot empty', async () => {
    const refused = async (...args: string[]) => {
      const { code, err } = await kronaut('channel', ...args);
      return [code, err.split('\n', 1)[0]];
    };
    const youtube = await seedAccount(root, workspaceId, {
      label: 'not-of-meta',
      provider: 'youtube',
      appId: appIds.youtube,
      accountId: 'youtube-channel',
      subjectId: null,
    });
    expect(await refused('delete-data', workspaceId, youtube, '--yes')).toEqual([
      1,
      expect.stringContaining('youtube is not one of them'),
    ]);
    const input = { requestId: randomUUID(), workspaceId, accountId: youtube };
    expect(await broker.client.call('meta.empty_channel', input)).not.toMatchObject({ kind: 'ok' });
    expect(await statusOf(youtube)).toBe('active');
    expect(await refused('delete-data', workspaceId, randomUUID(), '--yes')).toEqual([
      1,
      'this workspace has no channel with this id',
    ]);
    expect(await refused('delete-data', workspaceId, 'nonsense')).toEqual([
      2,
      expect.stringContaining('must be a UUID or start with acct_'),
    ]);
    expect(await refused('delete-data', workspaceId)).toEqual([2, expect.any(String)]);
    expect(await refused('delete')).toEqual([2, 'expected `channel delete-data`']);
  });
});

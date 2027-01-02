import { randomBytes } from 'node:crypto';
import { startTestDatabase } from '@kronaut/db/testing';
import { putBytes, stagePart } from '@kronaut/media/testing';
import type { JobHelpers } from 'graphile-worker';
import { sql } from 'kysely';
import { Temporal } from 'temporal-polyfill';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { CRON_TASKS } from '../../../infrastructure/jobs/cron-tasks.ts';
import { installJobQueue } from '../../../infrastructure/jobs/job-queue.ts';
import { advisoryLock, whileHeld } from '../../../testing/lock-wait.ts';
import { type Kept, type LookSetup, startLook } from '../check/testing.ts';
import { type UnownedFilesDeps, unownedFilesTask } from './task.ts';

let s: LookSetup;
// Proves that the folder is the one of this database.
let known: Kept;

beforeAll(async () => {
  const test = await startTestDatabase();
  s = await startLook(test, 'unowned');
  await installJobQueue(test.ownerUrl, s.owner);
});

afterAll(async () => {
  await s?.stop();
});

const foundedDaysAgo = (days: number) =>
  s.query(sql`update organizations set created_at = now() - make_interval(days => ${days})`);

beforeEach(async () => {
  await s.query(sql`delete from media_assets`);
  await s.query(sql`delete from brand_logos`);
  await s.query(sql`delete from cron_runs`);
  await s.query(sql`delete from security_events`);
  await s.query(
    sql`select graphile_worker.remove_job(key) from graphile_worker.jobs where key is not null`,
  );
  for (const key of await s.deps.store.list()) await s.deps.store.delete(key);
  for (const key of await s.deps.staging.list()) await s.deps.staging.remove(key);
  await foundedDaysAgo(8);
  known = await s.image(s.fx.a);
});

const newKey = () => randomBytes(32).toString('hex');

async function stray(key = newKey()): Promise<string> {
  await putBytes(s.deps.store, key, randomBytes(64));
  return key;
}

async function strayUpload(key = newKey()): Promise<string> {
  await stagePart(s.deps.staging, { key, part: 1 }, randomBytes(64));
  return key;
}

const DAY = 24;
const inHours = (hours: number) => () => Temporal.Now.instant().add({ hours });

async function run(
  changed: Partial<UnownedFilesDeps> = {},
  payload: unknown = {},
  abortSignal?: AbortSignal,
): Promise<void> {
  const task = unownedFilesTask({ ...s.deps, now: inHours(8 * DAY), ...changed });
  await task(payload, { abortSignal } as JobHelpers);
}

const stored = async () => (await s.deps.store.list()).filter((key) => key !== known.key);
const staged = () => s.deps.staging.list();

const lastRun = async () => {
  const [row] = await s.query(sql<{ outcome: string; detail: string }>`
    select outcome, detail from cron_runs where task = ${CRON_TASKS.unownedFiles}
     order by id desc limit 1`);
  return row;
};

describe('files that belong to nobody', () => {
  it('go after 7 days, and not before', async () => {
    await stray();
    await stray(`${newKey()}.png`);
    await strayUpload();
    await run({ now: inHours(7 * DAY - 1) });
    expect([(await stored()).length, (await staged()).length]).toEqual([2, 1]);
    expect(await lastRun()).toEqual({ outcome: 'ok', detail: '{"removed":0}' });
    await run({ now: inHours(7 * DAY + 1) });
    expect([await stored(), await staged()]).toEqual([[], []]);
    expect(await lastRun()).toEqual({ outcome: 'ok', detail: '{"removed":3}' });
  });

  it('are none that a row of any workspace names', async () => {
    const { a, b } = s.fx;
    const [image, clip, logo] = [await s.image(a), await s.video(b), await s.logo(b)];
    const upload = await strayUpload();
    await s.query(sql`insert into media_assets (workspace_id, kind, state, storage_key)
                      values (${a.workspaceId}, 'video', 'uploading', ${upload})`);
    await s.closed(b, 24 * 30);
    await stray();
    await run();
    await s.closed(b, null);
    expect(await stored()).toEqual([image.key, clip.key, clip.thumbnail.key, logo.key].sort());
    expect(await staged()).toEqual([upload]);
  });

  it('stay while publishing is paused, and for 7 days after a release', async () => {
    const key = await stray();
    await s.paused(() => run());
    expect(await stored()).toEqual([key]);
    const released = (hoursAgo: number) => sql`
      insert into security_events (kind, occurred_at)
      values ('instance.released', now() - make_interval(hours => ${hoursAgo}))`;
    await s.query(released(7 * DAY - 1));
    await run();
    expect(await stored()).toEqual([key]);
    await s.query(sql`delete from security_events`);
    await s.query(released(7 * DAY + 1));
    await run();
    expect(await stored()).toEqual([]);
  });

  it('stay when the database is younger than 7 days, as one that waits for its backup', async () => {
    const key = await stray();
    await foundedDaysAgo(6);
    await run();
    expect(await stored()).toEqual([key]);
  });

  it('are asked about again under the lock that an upload takes', async () => {
    const key = await stray();
    await whileHeld(
      s.owner,
      async (trx) => {
        await advisoryLock(`media_key:${key}`)(trx);
        await sql`insert into media_assets (workspace_id, kind, state, storage_key)
                  values (${s.fx.a.workspaceId}, 'video', 'uploading', ${key})`.execute(trx);
      },
      () => run(),
    );
    expect(await stored()).toEqual([key]);
  });
});

describe('a folder', () => {
  it('of another server stays as it is', async () => {
    const keys = [await stray(), await stray()].sort();
    const upload = await strayUpload();
    await s.deps.store.delete(known.key);
    await expect(run()).rejects.toThrow('the media folder is empty or the wrong one');
    expect([await stored(), await staged()]).toEqual([keys, [upload]]);
    expect((await lastRun())?.outcome).toBe('error');
  });

  it('stays as it is while no row names a file that could prove whose it is', async () => {
    const key = await stray();
    const upload = await strayUpload();
    await s.query(sql`delete from media_assets`);
    await run();
    expect([await stored(), await staged()]).toEqual([[key], [upload]]);
    expect(await lastRun()).toEqual({ outcome: 'ok', detail: '{"removed":0}' });
  });
});

describe('a run', () => {
  it('ends at the first error and removes no more', async () => {
    const [first, second] = [await stray(), await stray()].sort();
    const remove = () => Promise.reject(new Error('read-only file system'));
    await expect(run({ store: { ...s.deps.store, delete: remove } })).rejects.toThrow('read-only');
    expect(await stored()).toEqual([first, second]);
    expect(await lastRun()).toEqual({ outcome: 'error', detail: 'read-only file system' });
  });

  it('goes on in its queue where its time was over, and then with the uploads', async () => {
    const [first] = [await stray(), await stray()].sort();
    await strayUpload();
    await run({ limitMs: 0 }, { from: { shelf: 'stored', key: first } });
    const waiting = await s.query(sql<{ from: unknown; queue_name: string; key: string }>`
      select payload->'from' as "from", queue_name, j.key
        from graphile_worker._private_jobs j join graphile_worker._private_job_queues q on q.id = j.job_queue_id`);
    expect(waiting).toEqual([
      { from: { shelf: 'stored', key: first }, queue_name: 'stored-files', key: 'unowned_files' },
    ]);
    await run({}, { from: waiting[0]?.from });
    expect(await stored()).toEqual([first]);
    expect(await staged()).toEqual([]);
  });

  it('takes more files than one question holds', async () => {
    const keys = Array.from({ length: 1001 }, newKey);
    const gone: string[] = [];
    const store = {
      ...s.deps.store,
      list: async () => [...keys].sort(),
      arrivedAt: async () => new Date(0),
      delete: async (key: string) => {
        gone.push(key);
      },
    };
    await run({ store });
    expect(gone.sort()).toEqual(keys.sort());
  });
});

describe('the database', () => {
  it('knows each column that names a stored file', async () => {
    const rows = await s.query(sql<{ place: string }>`
      select table_name || '.' || column_name as place from information_schema.columns
       where table_schema = 'public' and column_name like '%storage_key%' order by 1`);
    expect(rows.map(({ place }) => place)).toEqual([
      'brand_logos.storage_key',
      'media_assets.storage_key',
      'media_renditions.storage_key',
    ]);
  });

  it('refuses more than 1000 keys at once', async () => {
    const keys = Array.from({ length: 1001 }, newKey);
    await expect(s.query(sql`select * from unowned_media_keys(${keys}::text[])`)).rejects.toThrow(
      'at most 1000',
    );
  });
});

import { randomBytes } from 'node:crypto';
import { join } from 'node:path';
import { startTestDatabase, type TestDatabase, withPool } from '@kronaut/db/testing';
import { createLocalStore, type MediaStore } from '@kronaut/media';
import { stagePart, TEST_SEALING } from '@kronaut/media/testing';
import { type JobHelpers, runOnce, type Task, type TaskList } from 'graphile-worker';
import { sql } from 'kysely';
import pino from 'pino';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { CRON_TASKS } from '../../../infrastructure/jobs/cron-tasks.ts';
import { installJobQueue, SILENT_JOB_LOGGER } from '../../../infrastructure/jobs/job-queue.ts';
import {
  enqueueMediaCheck,
  type MediaCheckPlace,
  type MediaCheckRun,
} from '../../../infrastructure/jobs/media-jobs.ts';
import { countDamagedFiles } from '../../system/damaged-files.ts';
import type { Tenant } from '../testing/db.ts';
import { runMediaProcess } from '../video/process.ts';
import { mediaCheckTask } from './task.ts';
import { type Kept, type LookSetup, startLook } from './testing.ts';

let test: TestDatabase;
let s: LookSetup;
let a: Tenant;

beforeAll(async () => {
  test = await startTestDatabase();
  s = await startLook(test, 'look-task');
  ({ a } = s.fx);
  await installJobQueue(test.ownerUrl, s.owner);
});

afterAll(async () => {
  await s?.stop();
});

beforeEach(async () => {
  for (const table of ['media_assets', 'media_checks', 'cron_runs']) {
    await s.query(sql`delete from ${sql.table(table)}`);
  }
  await s.query(
    sql`select graphile_worker.remove_job(key) from graphile_worker.jobs where key is not null`,
  );
});

const enqueue = (run: MediaCheckRun) =>
  s.fx.db.withActor({ kind: 'system' }, (trx) => enqueueMediaCheck(trx, run));

interface Waiting {
  readonly from: MediaCheckPlace;
  readonly failed: string | null;
  readonly queue_name: string;
  readonly max_attempts: number;
  readonly attempts: number;
}

const waiting = () =>
  s.query(sql<Waiting>`
    select payload->'from' as "from", payload->>'failed' as failed, queue_name, max_attempts, attempts
      from graphile_worker._private_jobs j join graphile_worker._private_job_queues q on q.id = j.job_queue_id
     order by j.id`);

const runs = () =>
  s.query(sql<{ outcome: string; detail: string }>`
    select outcome, detail from cron_runs where task = ${CRON_TASKS.mediaCheck} order by started_at`);

const workOn = (taskList: TaskList) =>
  withPool(test.appUrl, (pgPool) => runOnce({ pgPool, logger: SILENT_JOB_LOGGER, taskList }));

// runOnce ends while its last job still holds the queue, and leaves the jobs behind that one.
async function work(task: Task): Promise<void> {
  do await workOn({ [CRON_TASKS.mediaCheck]: task });
  while ((await waiting()).some((job) => job.attempts < job.max_attempts));
}

async function uploadAgain({ bytes }: Kept) {
  const { db, store, staging } = s.deps;
  const key = randomBytes(32).toString('hex');
  await stagePart(staging, { key, part: 1 }, bytes);
  const [row] = await s.query(sql<{ id: string }>`
    insert into media_assets (workspace_id, kind, state, storage_key)
    values (${a.workspaceId}, 'video', 'processing', ${key}) returning id`);
  if (row === undefined) throw new Error('no row');
  const logger = pino({ level: 'silent' });
  return await runMediaProcess(
    { db, store, staging, logger },
    { workspaceId: a.workspaceId, id: row.id },
  );
}

const helpers = (abortSignal?: AbortSignal) => ({ abortSignal }) as JobHelpers;
const daily = { _cron: { ts: '2026-12-31T02:11:00Z', backfilled: false } };

describe('the task', () => {
  it('goes to the end of its queue when its time is over, and goes on from there', async () => {
    await s.image(a);
    await enqueue({ from: 'start' });
    let limitMs = 0;
    await work(async (payload, given) => {
      await mediaCheckTask({ ...s.deps, limitMs })(payload, given);
      limitMs = 60_000;
    });
    const [first, second, ...more] = await runs();
    expect(more).toEqual([]);
    expect([first, second].map((run) => run?.outcome)).toEqual(['ok', 'ok']);
    expect(JSON.parse(first?.detail ?? '').files).toBe(0);
    expect(JSON.parse(second?.detail ?? '').files).toBe(1);
    expect(await waiting()).toEqual([]);
  });

  it('waits in its queue for the next start when the worker stops', async () => {
    await s.image(a);
    await mediaCheckTask(s.deps)(daily, helpers(AbortSignal.abort()));
    expect(await waiting()).toEqual([
      { from: 'start', failed: null, queue_name: 'stored-files', max_attempts: 1, attempts: 0 },
    ]);
  });

  it('does all marked files again when the next daily one comes while it runs', async () => {
    const [image, other] = [await s.image(a), await s.image(a)];
    await s.mark('media_assets', image);
    await enqueue({ from: 'weekly' });
    const payloads: unknown[] = [];
    await work(async (payload, given) => {
      payloads.push(payload);
      if (payloads.length > 1) return await mediaCheckTask(s.deps)(payload, given);
      await enqueue({ from: 'start' });
      await mediaCheckTask({ ...s.deps, limitMs: 0 })(payload, given);
    });
    expect(payloads).toEqual([{ from: 'weekly' }, { from: 'start' }]);
    expect(await s.marked('media_assets', image)).toBe(false);
    expect(await s.marked('media_assets', other)).toBe(false);
    expect(await waiting()).toEqual([]);
  });

  it('ends as failed when an earlier part of the same look did', async () => {
    await s.image(a);
    const failed = 'too little free disk space for a temporary file';
    await expect(
      mediaCheckTask({ ...s.deps, limitMs: 0 })({ from: 'weekly', failed }, helpers()),
    ).rejects.toThrow(failed);
    expect(await waiting()).toMatchObject([{ from: 'weekly', failed }]);
    await expect(work(mediaCheckTask(s.deps))).resolves.toBeUndefined();
    expect(await runs()).toEqual([
      { outcome: 'error', detail: failed },
      { outcome: 'error', detail: failed },
    ]);
    expect(await waiting()).toMatchObject([{ attempts: 1 }]);
  });

  it('ends as failed when it takes the place of a part that carries a reason', async () => {
    await s.image(a);
    await enqueue({ from: 'weekly', failed: 'one file could not be read' });
    await expect(mediaCheckTask(s.deps)(daily, helpers())).rejects.toThrow(
      'one file could not be read',
    );
    expect(await waiting()).toEqual([]);
  });

  it('has nothing to do with a look that failed the day before', async () => {
    await s.image(a);
    const failed = 'too little free disk space for a temporary file';
    await enqueue({ from: 'weekly', failed });
    await work(mediaCheckTask(s.deps));
    expect(await waiting()).toMatchObject([{ failed, attempts: 1 }]);
    await s.query(sql`delete from media_checks`);
    await mediaCheckTask({ ...s.deps, limitMs: 0 })(daily, helpers());
    expect(await waiting()).toMatchObject([{ failed: null, attempts: 0 }]);
    await work(mediaCheckTask(s.deps));
    expect((await runs()).map(({ outcome }) => outcome)).toEqual(['error', 'ok', 'ok']);
    expect(await waiting()).toEqual([]);
  });

  it('has the damaged files counted once it is done, for the system page', async () => {
    await s.damage(await s.image(a));
    await s.image(a);
    await enqueue({ from: 'start' });
    let counts = '';
    await workOn({
      [CRON_TASKS.mediaCheck]: mediaCheckTask(s.deps),
      [CRON_TASKS.damagedFiles]: async () => {
        counts = await countDamagedFiles(s.deps);
      },
    });
    expect(JSON.parse(counts)).toMatchObject([{ kind: 'original', files: 1, workspaces: 1 }]);
  });

  it('gives its own reason to the next part', async () => {
    for (let n = 0; n < 2; n++) await s.mark('media_assets', await s.image(a));
    const time = new AbortController();
    let files = 0;
    const check: MediaStore['check'] = () => {
      files += 1;
      if (files === 2) time.abort();
      return Promise.reject(new Error('no answer'));
    };
    const task = mediaCheckTask({ ...s.deps, store: { ...s.deps.store, check } });
    await expect(task(daily, helpers(time.signal))).rejects.toThrow('"failed":1');
    expect(await waiting()).toMatchObject([{ failed: expect.stringContaining('"failed":1') }]);
  });

  it('starts at once when an upload puts back a video whose thumbnail is damaged', async () => {
    const [video, whole] = [await s.video(a), await s.video(a)];
    await s.mark('media_renditions', video.thumbnail);
    expect(await uploadAgain(whole)).toBe('duplicate');
    expect(await waiting()).toEqual([]);
    expect(await uploadAgain(video)).toBe('duplicate');
    expect(await waiting()).toMatchObject([{ from: 'start', queue_name: 'stored-files' }]);
  });

  it('has the media server told about the keys at its start only, and looks even when that fails', async () => {
    const image = await s.image(a);
    await s.damage(image);
    const tellMediaServer = vi.fn(() => Promise.reject(new Error('read-only file system')));
    const task = mediaCheckTask({ ...s.deps, encrypting: { tellMediaServer } });
    await task({ from: 'weekly' }, helpers());
    expect(tellMediaServer).not.toHaveBeenCalled();
    await s.query(sql`delete from media_checks`);
    await s.putBack(image);
    await task(daily, helpers());
    expect(tellMediaServer).toHaveBeenCalledOnce();
    expect(s.log.error).toHaveBeenCalledWith(
      expect.anything(),
      'the state file of the media folder cannot be written',
    );
    expect(await s.marked('media_assets', image)).toBe(false);
  });

  it('is done once all was looked at', async () => {
    await s.image(a);
    await mediaCheckTask(s.deps)(daily, helpers());
    expect(await waiting()).toEqual([]);
    expect(JSON.parse((await runs())[0]?.detail ?? '').files).toBe(1);
  });

  it('fails with the reason when the media folder is empty, and waits for the next day', async () => {
    await s.image(a);
    const store = createLocalStore(join(s.fx.root, 'empty'), TEST_SEALING);
    await expect(mediaCheckTask({ ...s.deps, store })(daily, helpers())).rejects.toThrow();
    expect(await runs()).toEqual([
      {
        outcome: 'error',
        detail: 'the media folder is empty or the wrong one: none of the stored files is there',
      },
    ]);
    expect(await waiting()).toEqual([]);
  });

  it('fails when a file could not be looked at', async () => {
    await s.image(a);
    const check = () => Promise.reject(new Error('no answer'));
    const store = { ...s.deps.store, check };
    await expect(mediaCheckTask({ ...s.deps, store })(daily, helpers())).rejects.toThrow(
      '"failed":1',
    );
    expect((await runs())[0]?.outcome).toBe('error');
  });
});

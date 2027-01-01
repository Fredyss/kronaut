import { startTestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { Temporal } from 'temporal-polyfill';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { recordCronRun } from '../../infrastructure/jobs/cron-run.ts';
import { CRON_TASKS } from '../../infrastructure/jobs/cron-tasks.ts';
import { type LookSetup, startLook } from '../media/check/testing.ts';
import { asUser } from '../media/testing/db.ts';
import { countDamagedFiles, storedFiles } from './damaged-files.ts';
import { cronStatus } from './status.ts';

let s: LookSetup;

beforeAll(async () => {
  s = await startLook(await startTestDatabase(), 'damaged-files');
});

afterAll(async () => {
  await s?.stop();
});

beforeEach(async () => {
  for (const table of ['media_assets', 'brand_logos', 'cron_runs']) {
    await s.query(sql`delete from ${sql.table(table)}`);
  }
});

const { damagedFiles: COUNT, mediaCheck: LOOK } = CRON_TASKS;

const run = (task: string, detail: () => Promise<string>) => recordCronRun(s.fx.db, task, detail);
const count = (deps = s.deps) => run(COUNT, () => countDamagedFiles(deps));
const lookedAt = () => run(LOOK, async () => '{}');

const jobs = () =>
  s.fx.db.withTenant(s.fx.a.workspaceId, asUser(s.fx.a), (trx) =>
    cronStatus(trx, Temporal.Now.instant(), [COUNT, LOOK]),
  );
const page = async () => {
  const cron = await jobs();
  return await s.fx.db.withTenant(s.fx.a.workspaceId, asUser(s.fx.a), (trx) =>
    storedFiles(trx, cron),
  );
};

async function counted() {
  await count();
  return (await page()).damaged;
}

it('counts the damaged files of every workspace by kind, and names none of them', async () => {
  const { a, b } = s.fx;
  expect(await counted()).toEqual([]);
  const [first, second, third] = [await s.image(a), await s.video(a), await s.image(b)];
  const logo = await s.logo(b);
  await s.image(a);
  for (const file of [second, third]) await s.mark('media_assets', file);
  await s.query(
    sql`update media_assets set damaged_at = '2026-12-30T08:00:00Z' where id = ${first.id}`,
  );
  await s.mark('media_renditions', second.thumbnail);
  await s.mark('brand_logos', logo);
  const recent = expect.stringMatching(/^\d{4}-\d\d-\d\dT[\d:.]+Z$/);
  expect(await counted()).toEqual([
    { kind: 'original', files: 3, workspaces: 2, since: '2026-12-30T08:00:00.000Z' },
    { kind: 'thumbnail', files: 1, workspaces: 1, since: recent },
    { kind: 'logo', files: 1, workspaces: 1, since: recent },
  ]);
});

it('leaves out a deleted medium, and the original of a cleared one', async () => {
  const { a } = s.fx;
  const before = await counted();
  const [deleted, cleared] = [await s.video(a), await s.video(a)];
  for (const video of [deleted, cleared]) await s.mark('media_assets', video);
  await s.mark('media_renditions', deleted.thumbnail);
  await s.query(sql`update media_assets set deleted_at = now() where id = ${deleted.id}`);
  await s.query(sql`update media_assets set original_purged_at = now(), original_removed_at = now()
                     where id = ${cleared.id}`);
  expect(await counted()).toEqual(before);
});

describe('the look on the page', () => {
  const startedBefore = (task: string, hours: number) =>
    s.query(sql`update cron_runs set started_at = now() - make_interval(mins => ${hours * 60})
      where task = ${task}`);

  it('is never before the first look and the first count', async () => {
    expect(await page()).toMatchObject({ look: 'never', damaged: [] });
    await lookedAt();
    expect((await page()).look).toBe('never');
    await s.query(sql`delete from cron_runs`);
    await count();
    expect((await page()).look).toBe('never');
  });

  it('is ok once both went well', async () => {
    await lookedAt();
    await count();
    expect((await page()).look).toBe('ok');
  });

  it('is running until it is done', async () => {
    await count();
    await run(LOOK, async () => {
      expect((await page()).look).toBe('running');
      return '{}';
    });
  });

  it.each([
    [LOOK, 49],
    [COUNT, 3],
  ])('is failed while %s is overdue', async (task, hours) => {
    await lookedAt();
    await count();
    await startedBefore(task, hours);
    expect((await page()).look).toBe('failed');
  });

  it('is failed once a look without an end is well over its hour, and the jobs say why', async () => {
    await count();
    await s.query(sql`insert into cron_runs (task) values (${LOOK})`);
    await startedBefore(LOOK, 1.9);
    expect((await page()).look).toBe('running');
    await startedBefore(LOOK, 2.1);
    expect((await page()).look).toBe('failed');
    expect((await jobs()).find(({ task }) => task === LOOK)).toMatchObject({
      outcome: 'error',
      finishedAt: null,
      detail: expect.stringContaining('the run was cut off'),
      stale: false,
    });
  });

  it('is running for a task without a limit, however long it takes', async () => {
    await s.query(sql`insert into cron_runs (task) values (${COUNT})`);
    await startedBefore(COUNT, 30);
    expect((await jobs()).find(({ task }) => task === COUNT)).toMatchObject({
      outcome: null,
      detail: null,
    });
  });

  it('is failed after a look that failed', async () => {
    await count();
    await expect(run(LOOK, () => Promise.reject(new Error('empty')))).rejects.toThrow('empty');
    expect((await page()).look).toBe('failed');
  });

  it('is failed after a count that failed, and the page keeps the last good one', async () => {
    await s.mark('media_assets', await s.image(s.fx.b));
    const before = await counted();
    expect(before).not.toEqual([]);
    await lookedAt();
    const db = { ...s.deps.db, withTenant: () => Promise.reject(new Error('no answer')) };
    await expect(count({ ...s.deps, db })).rejects.toThrow('could not be counted');
    expect(await page()).toMatchObject({ look: 'failed', damaged: before });
  });
});

it('says what the encryption waits for, from its last run', async () => {
  const waitsFor = async () => (await page()).waitsFor;
  const ran = (outcome: string, detail: string) =>
    s.query(sql`insert into cron_runs (task, started_at, finished_at, outcome, detail)
                values ('media_encrypt', clock_timestamp(), clock_timestamp(), ${outcome}, ${detail})`);
  await s.query(sql`update instance_state set media_keys = '{"1": "aa"}', media_encrypted = null`);
  expect(await waitsFor()).toBeNull();
  await ran('ok', '{"waitsFor":"missing_file","files":2}');
  expect(await waitsFor()).toBe('missing_file');
  await ran('error', 'the media folder is empty');
  expect(await waitsFor()).toBeNull();
  await ran('ok', '{"files":2}');
  expect(await waitsFor()).toBeNull();
  await ran('ok', '{"waitsFor":"temporary_file"}');
  await s.query(sql`update instance_state set media_encrypted = 1`);
  expect(await waitsFor()).toBeNull();
});

it('says which media key is the newest, and whether every file is under it', async () => {
  const keys = async () => {
    const { mediaKey, encrypted } = await page();
    return { mediaKey, encrypted };
  };
  const set = (fingerprints: string, reached: number | null) =>
    s.query(sql`update instance_state set media_keys = ${fingerprints}::jsonb,
                                          media_encrypted = ${reached}`);
  await set('{}', null);
  expect(await keys()).toEqual({ mediaKey: null, encrypted: false });
  await set('{"1": "aa"}', null);
  expect(await keys()).toEqual({ mediaKey: 1, encrypted: false });
  await set('{"1": "aa"}', 1);
  expect(await keys()).toEqual({ mediaKey: 1, encrypted: true });
  await set('{"9": "aa", "10": "bb"}', 9);
  expect(await keys()).toEqual({ mediaKey: 10, encrypted: false });
});

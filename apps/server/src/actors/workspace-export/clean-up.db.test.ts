import { randomUUID } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { toChunks } from '@kronaut/media/testing';
import { sql } from 'kysely';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { cleanUpExports } from './clean-up.ts';
import { runExport } from './run.ts';
import type { ExportRef } from './store.ts';
import { type ExportsDb, startExports, type Tenant } from './testing/setup.ts';

let test: TestDatabase;
let exports: ExportsDb;
let tenant: Tenant;
let count = 0;

beforeAll(async () => {
  test = await startTestDatabase();
  exports = await startExports(test);
});

afterAll(async () => {
  await exports?.stop();
  await test?.stop();
});

beforeEach(async () => {
  await exports.query(sql`delete from workspace_exports`);
  await exports.query(sql`delete from graphile_worker._private_jobs`);
  await cleanUp();
  tenant = await exports.tenant(`clean-${++count}`);
});

async function cleanUp(): Promise<Record<string, number>> {
  const { db, logger } = exports.deps;
  const detail = await cleanUpExports({ db, logger, exportFiles: exports.files });
  return JSON.parse(detail) as Record<string, number>;
}

async function ready(): Promise<ExportRef> {
  const ref = await exports.request(tenant);
  await runExport(exports.deps, ref, { final: false });
  return ref;
}

const bytes = (text: string) => toChunks(Buffer.from(text));

function age(ref: ExportRef, interval: string): Promise<unknown> {
  return exports.query(sql`
    update workspace_exports set created_at = created_at - ${interval}::interval,
           expires_at = expires_at - ${interval}::interval where id = ${ref.id}`);
}

function job(change: string): Promise<unknown> {
  return exports.query(sql`update graphile_worker._private_jobs set ${sql.raw(change)}`);
}

describe('an export whose time is over', () => {
  it('loses its file after 3 days, and not before', async () => {
    const ref = await ready();
    await age(ref, '71 hours');
    expect(await cleanUp()).toEqual({ expired: 0, lost: 0, strays: 0, failed: 0 });
    expect(await exports.listed()).toEqual([`${ref.id}.zip`]);
    await age(ref, '1 hour');
    expect(await cleanUp()).toEqual({ expired: 1, lost: 0, strays: 0, failed: 0 });
    expect(await exports.listed()).toEqual([]);
    expect(await exports.row(ref)).toMatchObject({ state: 'expired' });
  });

  it('loses its row after 30 days', async () => {
    const ref = await ready();
    await age(ref, '29 days');
    await cleanUp();
    expect(await exports.row(ref)).toMatchObject({ state: 'expired' });
    await age(ref, '1 day');
    await cleanUp();
    expect(await exports.row(ref)).toBeUndefined();
  });
});

describe('an export without a job that can run', () => {
  it.each([
    ['is gone', sql`delete from graphile_worker._private_jobs`],
    ['has used its tries', sql`update graphile_worker._private_jobs set attempts = max_attempts`],
  ])('fails when its job %s', async (_, change) => {
    const ref = await exports.request(tenant);
    await exports.query(change);
    expect(await cleanUp()).toMatchObject({ lost: 1 });
    expect(await exports.row(ref)).toMatchObject({ state: 'failed', error_code: 'timed_out' });
    expect((await exports.call(tenant.auth, 'POST', exports.pathOf(tenant))).status).toBe(202);
  });

  it.each([
    ['waits', 'attempts = 0'],
    ['waits for its last try', 'attempts = max_attempts - 1'],
    ['is on its last try', "attempts = max_attempts, locked_at = now(), locked_by = 'w'"],
  ])('stays when its job %s', async (_, change) => {
    const ref = await exports.request(tenant);
    await job(change);
    expect(await cleanUp()).toMatchObject({ lost: 0 });
    expect(await exports.row(ref)).toMatchObject({ state: 'queued' });
  });

  it('loses the part file in the same round', async () => {
    const ref = await exports.request(tenant);
    const runId = randomUUID();
    await exports.query(sql`
      update workspace_exports set state = 'running', run_id = ${runId}, started_at = now()
       where id = ${ref.id}`);
    await exports.files.write(ref.id, runId, bytes('half'));
    await exports.query(sql`delete from graphile_worker._private_jobs`);
    expect(await cleanUp()).toEqual({ expired: 0, lost: 1, strays: 1, failed: 0 });
    expect(await exports.listed()).toEqual([]);
  });
});

describe('a file that belongs to nothing', () => {
  it('goes when it has no row, or its row is not ready', async () => {
    const failed = await exports.request(tenant);
    await runExport({ ...exports.deps, limitMs: 0 }, failed, { final: true });
    await writeFile(exports.zipPath(failed), 'late');
    await writeFile(exports.zipPath({ ...failed, id: randomUUID() }), 'no row');
    await exports.files.write(randomUUID(), randomUUID(), bytes('no row'));
    expect(await cleanUp()).toMatchObject({ strays: 3 });
    expect(await exports.listed()).toEqual([]);
  });

  it('goes when it is the part file of an older run, and the current one stays', async () => {
    const ref = await exports.request(tenant);
    const runId = randomUUID();
    await exports.query(sql`
      update workspace_exports set state = 'running', run_id = ${runId}, started_at = now()
       where id = ${ref.id}`);
    await exports.files.write(ref.id, runId, bytes('current'));
    await exports.files.write(ref.id, randomUUID(), bytes('older'));
    expect(await cleanUp()).toMatchObject({ strays: 1, lost: 0 });
    expect(await exports.listed()).toEqual([`${ref.id}.${runId}.part`]);
  });

  it('stays while its workspace could not be read', async () => {
    const ref = await ready();
    const { db, logger } = exports.deps;
    const broken = {
      sweeps: db.sweeps,
      withTenant: () => Promise.reject(new Error('no database')),
    } as unknown as typeof db;
    const run = cleanUpExports({ db: broken, logger, exportFiles: exports.files });
    await expect(run).rejects.toThrow('"failed"');
    expect(await exports.listed()).toEqual([`${ref.id}.zip`]);
  });
});

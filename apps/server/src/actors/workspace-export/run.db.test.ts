import { spawn } from 'node:child_process';
import { randomBytes, randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { dirname } from 'node:path';
import { createDatabase, type Database, type TenantDb } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { type MediaStore, storageKey } from '@kronaut/media';
import type { JobHelpers } from 'graphile-worker';
import { sql } from 'kysely';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { wipeProfile } from '../../broker-steps/wipe/wipe.ts';
import { lockExports, outdateExports } from '../../infrastructure/exports/outdate.ts';
import { whileHeld } from '../../testing/lock-wait.ts';
import { cleanUpExports } from './clean-up.ts';
import { type ExportDeps, runExport, workspaceExportTask } from './run.ts';
import type { ExportRef } from './store.ts';
import {
  addMediaFile,
  type ExportsDb,
  putFile,
  startExports,
  type Tenant,
} from './testing/setup.ts';
import { failingStore, storeOf, stuckStore } from './testing/stores.ts';
import { readZip } from './testing/zip.ts';

const FIRST = { final: false };
const FILE = Buffer.from('one picture');

let test: TestDatabase;
let exports: ExportsDb;
let brokerDb: Database;
let tenant: Tenant;
let mediaId: string;
let count = 0;

beforeAll(async () => {
  test = await startTestDatabase();
  exports = await startExports(test);
  brokerDb = createDatabase({ connectionString: test.brokerUrl });
});

afterAll(async () => {
  await brokerDb?.destroy();
  await exports?.stop();
  await test?.stop();
});

beforeEach(async () => {
  tenant = await exports.tenant(`run-${++count}`);
  mediaId = await addMediaFile(exports, tenant.workspaceId, FILE);
  exports.logged.length = 0;
});

function using(store: MediaStore): ExportDeps {
  return { ...exports.deps, store };
}

async function filesOf({ id }: ExportRef): Promise<string[]> {
  return (await exports.listed()).filter((name) => name.startsWith(id));
}

async function partOf(ref: ExportRef): Promise<string> {
  return await vi.waitFor(async () => {
    const [name] = await filesOf(ref);
    if (name === undefined || !name.endsWith('.part')) throw new Error('no part file yet');
    return name;
  });
}

async function expectWhole(ref: ExportRef): Promise<void> {
  expect(await exports.row(ref)).toMatchObject({ state: 'ready', error_code: null });
  expect(await filesOf(ref)).toEqual([`${ref.id}.zip`]);
  const zip = await readZip(exports.zipPath(ref));
  expect(zip.bytes(`media/${mediaId}.png`)).toEqual(FILE);
  expect(zip.manifest().missing).toEqual([]);
}

function notices(): Promise<{ user: string }[]> {
  return exports.query(sql<{ user: string }>`
    select j.payload->>'userId' as user from graphile_worker._private_jobs j
      join graphile_worker._private_tasks t on t.id = j.task_id
     where t.identifier = 'workspace_notice' and j.payload->>'workspaceId' = ${tenant.workspaceId}`);
}

async function wipe(): Promise<void> {
  const { workspaceId } = tenant;
  await brokerDb.withTenant(workspaceId, { kind: 'system' }, (trx) =>
    wipeProfile(trx, { workspaceId, accountId: randomUUID() }),
  );
}

function attempt(ref: ExportRef, deps: ExportDeps, attempts: number): Promise<unknown> {
  const helpers = { job: { attempts, max_attempts: 3 } } as unknown as JobHelpers;
  return Promise.resolve(workspaceExportTask(deps)(ref, helpers));
}

describe('making an export', () => {
  it('ends ready, with its size, and tells every owner', async () => {
    await exports.member(tenant, `${tenant.label}-owner`, 'owner');
    await exports.member(tenant, `${tenant.label}-admin`, 'admin');
    const ref = await exports.request(tenant);
    expect(await runExport(exports.deps, ref, FIRST)).toBe('ready');
    await expectWhole(ref);
    expect(await notices()).toHaveLength(2);
  });

  it.each([
    ['image/jpeg', 'jpg'],
    ['image/png', 'png'],
    ['image/webp', 'webp'],
    ['video/mp4', 'mp4'],
  ])('names a file of type %s with the extension %s', async (mime, extension) => {
    const id = await addMediaFile(exports, tenant.workspaceId, FILE, mime);
    const ref = await exports.request(tenant);
    await runExport(exports.deps, ref, FIRST);
    const zip = await readZip(exports.zipPath(ref));
    expect(zip.bytes(`media/${id}.${extension}`)).toEqual(FILE);
  });

  it('names a file that was removed meanwhile, and still succeeds', async () => {
    const lost = await addMediaFile(exports, tenant.workspaceId, null);
    const ref = await exports.request(tenant);
    expect(await runExport(exports.deps, ref, FIRST)).toBe('ready');
    const zip = await readZip(exports.zipPath(ref));
    expect(zip.manifest().missing).toEqual([lost]);
    expect(zip.names).toContain(`media/${mediaId}.png`);
    expect(zip.names.filter((name) => name.includes(lost))).toEqual([]);
  });

  it('lists a cleared video as cleared, not as missing, and takes its thumbnail', async () => {
    const video = await addMediaFile(exports, tenant.workspaceId, null, 'video/mp4');
    const poster = storageKey(tenant.workspaceId, randomBytes(32));
    const picture = Buffer.from('the first frame');
    await putFile(exports, poster, picture);
    await exports.query(sql`
      update media_assets set original_purged_at = now() where id = ${video}`);
    await exports.query(sql`
      insert into media_renditions
        (workspace_id, media_asset_id, purpose, transform_hash, storage_key, sha256, mime, bytes)
      values (${tenant.workspaceId}, ${video}, 'thumb_768', ${randomBytes(32)}, ${poster},
              ${randomBytes(32)}, 'image/webp', ${picture.length})`);
    const ref = await exports.request(tenant);
    expect(await runExport(exports.deps, ref, FIRST)).toBe('ready');
    const zip = await readZip(exports.zipPath(ref));
    expect(zip.manifest()).toMatchObject({ cleared: [video] });
    expect(zip.manifest().missing).not.toContain(video);
    expect(zip.bytes(`thumbnails/${video}.webp`)).toEqual(picture);
    expect(zip.names).not.toContain(`media/${video}.mp4`);

    await exports.store.delete(poster);
    const again = await exports.request(tenant);
    expect(await runExport(exports.deps, again, FIRST)).toBe('ready');
    const without = (await readZip(exports.zipPath(again))).manifest();
    expect(without).toMatchObject({ cleared: [video] });
    expect(without.missing).not.toContain(video);
  });

  it('writes every row of a table that is longer than one fetch', async () => {
    await exports.query(sql`
      insert into tags (workspace_id, name, color)
      select ${tenant.workspaceId}, 'tag "' || n || E'"\n', 'red' from generate_series(1, 401) n`);
    const ref = await exports.request(tenant);
    await runExport(exports.deps, ref, FIRST);
    const names = (await readZip(exports.zipPath(ref))).rows('tags').map((row) => row.name);
    expect(new Set(names).size).toBe(401);
    expect(names).toContain('tag "401"\n');
  });
});

describe('an export that fails', () => {
  it('is tried again twice, then ends as failed, and never leaves a file', async () => {
    const ref = await exports.request(tenant);
    const broken = using(failingStore('EIO'));
    for (const attempts of [1, 2]) {
      await expect(attempt(ref, broken, attempts)).rejects.toThrow('no file for you');
      expect(await exports.row(ref)).toMatchObject({ state: 'running', error_code: null });
      expect(await filesOf(ref)).toEqual([]);
    }
    await attempt(ref, broken, 3);
    expect(await exports.row(ref)).toMatchObject({ state: 'failed', error_code: 'internal' });
    expect(await filesOf(ref)).toEqual([]);
    expect(await notices()).toEqual([]);
  });

  it('succeeds on a later try', async () => {
    const ref = await exports.request(tenant);
    await expect(attempt(ref, using(failingStore('EIO')), 1)).rejects.toThrow('no file for you');
    await attempt(ref, exports.deps, 2);
    await expectWhole(ref);
  });

  it('ends at once when the disk has less than the media and 1 GiB free', async () => {
    const ref = await exports.request(tenant);
    const gib = 1024 ** 3;
    const files = { ...exports.files, freeBytes: async () => gib + FILE.length - 1 };
    expect(await runExport({ ...exports.deps, files }, ref, FIRST)).toBe('failed');
    expect(await exports.row(ref)).toMatchObject({ state: 'failed', error_code: 'no_space' });
    const next = await exports.request(tenant);
    const enough = { ...exports.files, freeBytes: async () => gib + FILE.length };
    expect(await runExport({ ...exports.deps, files: enough }, next, FIRST)).toBe('ready');
  });

  it('ends at once when the disk fills up while it writes', async () => {
    const ref = await exports.request(tenant);
    expect(await runExport(using(failingStore('ENOSPC')), ref, FIRST)).toBe('failed');
    expect(await exports.row(ref)).toMatchObject({ state: 'failed', error_code: 'no_space' });
    expect(await filesOf(ref)).toEqual([]);
  });

  it('ends at once when it takes too long', async () => {
    const ref = await exports.request(tenant);
    const slow = { ...using(stuckStore()), limitMs: 300 };
    expect(await runExport(slow, ref, FIRST)).toBe('failed');
    expect(await exports.row(ref)).toMatchObject({ state: 'failed', error_code: 'timed_out' });
    expect(await filesOf(ref)).toEqual([]);
  });

  it('goes back to the queue when the server shuts down', async () => {
    const ref = await exports.request(tenant);
    const stop = new AbortController();
    const run = runExport(using(stuckStore()), ref, { final: false, shutdown: stop.signal });
    await partOf(ref);
    stop.abort();
    await expect(run).rejects.toThrow('aborted');
    expect(await exports.row(ref)).toMatchObject({ state: 'running' });
    expect(await filesOf(ref)).toEqual([]);
    expect(await runExport(exports.deps, ref, FIRST)).toBe('ready');
  });
});

describe('a run that is not alone', () => {
  it('starts over after its process was killed in the middle of a file', async () => {
    const ref = await exports.request(tenant);
    const script = new URL('testing/killed-run.ts', import.meta.url).pathname;
    const root = dirname(dirname(exports.zipPath(ref)));
    const args = [script, test.appUrl, root, ref.workspaceId, ref.id];
    const child = spawn(process.execPath, args, { stdio: 'inherit' });
    const exited = once(child, 'exit');
    const part = await vi.waitFor(() => partOf(ref), { timeout: 20_000, interval: 50 });
    child.kill('SIGKILL');
    await exited;
    expect(await filesOf(ref)).toEqual([part]);
    expect(await exports.row(ref)).toMatchObject({ state: 'running' });
    expect(await runExport(exports.deps, ref, FIRST)).toBe('ready');
    await expectWhole(ref);
  });

  it('gives way to a newer run of the same export', async () => {
    const ref = await exports.request(tenant);
    const gate = Promise.withResolvers<void>();
    const opened = Promise.withResolvers<void>();
    const slow = storeOf(async (key) => {
      opened.resolve();
      await gate.promise;
      return await exports.store.open(key);
    });
    const older = runExport(using(slow), ref, FIRST);
    await opened.promise;
    expect(await runExport(exports.deps, ref, FIRST)).toBe('ready');
    gate.resolve();
    expect(await older).toBe('replaced');
    await expectWhole(ref);
    expect(await notices()).toHaveLength(1);
  });

  it('leaves the part file of a newer run alone when it was slow to start', async () => {
    const ref = await exports.request(tenant);
    const gate = Promise.withResolvers<void>();
    const listing = Promise.withResolvers<void>();
    const files = {
      ...exports.files,
      list: async () => {
        listing.resolve();
        await gate.promise;
        return await exports.files.list();
      },
    };
    const older = runExport({ ...exports.deps, files }, ref, FIRST);
    await listing.promise;
    const opened = Promise.withResolvers<void>();
    const finish = Promise.withResolvers<void>();
    const slow = storeOf(async (key) => {
      opened.resolve();
      await finish.promise;
      return await exports.store.open(key);
    });
    const newer = runExport(using(slow), ref, FIRST);
    await opened.promise;
    gate.resolve();
    expect(await older).toBe('replaced');
    finish.resolve();
    expect(await newer).toBe('ready');
    await expectWhole(ref);
  });

  it('cannot fail an export that a newer run has taken over', async () => {
    const ref = await exports.request(tenant);
    const gate = Promise.withResolvers<null>();
    const opened = Promise.withResolvers<void>();
    const slow = storeOf(() => {
      opened.resolve();
      return gate.promise;
    });
    const older = runExport(using(slow), ref, { final: true });
    await opened.promise;
    expect(await runExport(exports.deps, ref, FIRST)).toBe('ready');
    gate.reject(new Error('too late'));
    expect(await older).toBe('replaced');
    await expectWhole(ref);
  });

  it('drops its file when the export was given up meanwhile', async () => {
    const ref = await exports.request(tenant);
    const store = storeOf(async (key) => {
      await exports.query(sql`
        update workspace_exports
           set state = 'failed', error_code = 'timed_out', finished_at = now()
         where id = ${ref.id}`);
      return await exports.store.open(key);
    });
    expect(await runExport(using(store), ref, FIRST)).toBe('replaced');
    expect(await exports.row(ref)).toMatchObject({ state: 'failed', error_code: 'timed_out' });
    expect(await filesOf(ref)).toEqual([]);
  });
});

describe('an export that is not the only one', () => {
  it('replaces the older file once it is ready, and not before', async () => {
    const other = await exports.tenant(`${tenant.label}-other`);
    const theirs = await exports.request(other);
    await runExport(exports.deps, theirs, FIRST);
    const older = await exports.request(tenant);
    await runExport(exports.deps, older, FIRST);
    const newer = await exports.request(tenant);
    await expect(runExport(using(failingStore('EIO')), newer, FIRST)).rejects.toThrow();
    await expectWhole(older);
    expect(await runExport(exports.deps, newer, FIRST)).toBe('ready');
    await expectWhole(newer);
    expect(await exports.row(older)).toMatchObject({ state: 'expired' });
    expect(await filesOf(older)).toEqual([]);
    expect(await exports.row(theirs)).toMatchObject({ state: 'ready' });
    expect(await filesOf(theirs)).toEqual([`${theirs.id}.zip`]);
  });

  it('keeps the older file when the newer export is not committed', async () => {
    const older = await exports.request(tenant);
    await runExport(exports.deps, older, FIRST);
    const newer = await exports.request(tenant);
    await exports.query(sql`
      create function refuse_ready() returns trigger language plpgsql as $$
      begin raise exception 'no commit'; end $$`);
    await exports.query(sql`
      create constraint trigger refuse_ready after update on workspace_exports
        deferrable initially deferred for each row when (new.state = 'ready')
        execute function refuse_ready()`);
    try {
      await expect(runExport(exports.deps, newer, FIRST)).rejects.toThrow('no commit');
    } finally {
      await exports.query(sql`drop function refuse_ready() cascade`);
    }
    await expectWhole(older);
    expect(await runExport(exports.deps, newer, FIRST)).toBe('ready');
    expect(await filesOf(older)).toEqual([]);
  });

  it('is ready even if the older file cannot be deleted, which the cleanup then does', async () => {
    const older = await exports.request(tenant);
    await runExport(exports.deps, older, FIRST);
    const newer = await exports.request(tenant);
    const files = { ...exports.files, remove: () => Promise.reject(new Error('EIO')) };
    expect(await runExport({ ...exports.deps, files }, newer, FIRST)).toBe('ready');
    await expectWhole(newer);
    expect(await exports.row(older)).toMatchObject({ state: 'expired' });
    expect(await filesOf(older)).toEqual([`${older.id}.zip`]);
    const { db, logger } = exports.deps;
    await cleanUpExports({ db, logger, exportFiles: exports.files });
    expect(await filesOf(older)).toEqual([]);
  });
});

describe('an export of a workspace whose channel data is wiped', () => {
  it('starts over when it was being made', async () => {
    const ref = await exports.request(tenant);
    const store = storeOf(async (key) => {
      await wipe();
      return await exports.store.open(key);
    });
    await expect(attempt(ref, using(store), 1)).rejects.toThrow('was wiped');
    expect(await exports.row(ref)).toMatchObject({ state: 'running', outdated: true });
    expect(await filesOf(ref)).toEqual([]);
    await attempt(ref, exports.deps, 2);
    await expectWhole(ref);
  });

  it('is made as usual when it still waits', async () => {
    const ref = await exports.request(tenant);
    await wipe();
    expect(await runExport(exports.deps, ref, FIRST)).toBe('ready');
  });

  it('ends at once when it is ready, and nothing else changes', async () => {
    const other = await exports.tenant(`${tenant.label}-other`);
    const theirs = await exports.request(other);
    await runExport(exports.deps, theirs, FIRST);
    const ref = await exports.request(tenant);
    await runExport(exports.deps, ref, FIRST);
    await wipe();
    const path = `${exports.pathOf(tenant, ref)}/file`;
    expect((await exports.call(tenant.auth, 'GET', path)).status).toBe(404);
    const theirPath = `${exports.pathOf(other, theirs)}/file`;
    const answer = await exports.call(other.auth, 'GET', theirPath);
    expect(answer.status).toBe(200);
    await answer.body?.cancel();
    const { db, logger } = exports.deps;
    await cleanUpExports({ db, logger, exportFiles: exports.files });
    expect(await exports.row(ref)).toMatchObject({ state: 'expired' });
    expect(await filesOf(ref)).toEqual([]);
  });
});

describe('an export beside the removal of data', () => {
  it('is asked for only once the removal is committed', async () => {
    const remove = (trx: TenantDb) => outdateExports(trx, tenant.workspaceId);
    const ref = await whileHeld(exports.owner, remove, () => exports.request(tenant));
    expect(await exports.row(ref)).toMatchObject({ state: 'queued', outdated: false });
  });

  it('is not missed when it is just being asked for', async () => {
    const { workspaceId, userId } = tenant;
    const ask = async (trx: TenantDb) => {
      await lockExports(trx, workspaceId);
      await trx
        .insertInto('workspace_exports')
        .values({ workspace_id: workspaceId, requested_by_user_id: userId })
        .execute();
    };
    await whileHeld(exports.owner, ask, () => wipe());
    const [row] = await exports.query(sql`
      select outdated from workspace_exports where workspace_id = ${workspaceId}`);
    expect(row).toEqual({ outdated: true });
  });

  it('finishes only once the removal is committed, and then starts over', async () => {
    const older = await exports.request(tenant);
    await runExport(exports.deps, older, FIRST);
    const newer = await exports.request(tenant);
    let removal: TenantDb | undefined;
    const lock = async (trx: TenantDb) => {
      removal = trx;
      await lockExports(trx, tenant.workspaceId);
    };
    const remove = async () => {
      if (removal !== undefined) await outdateExports(removal, tenant.workspaceId);
    };
    const run = () => runExport(exports.deps, newer, FIRST);
    await expect(whileHeld(exports.owner, lock, run, remove)).rejects.toThrow('was wiped');
    expect(await exports.row(older)).toMatchObject({ state: 'ready', outdated: true });
    expect(await runExport(exports.deps, newer, FIRST)).toBe('ready');
  });
});

describe('a job without an open export', () => {
  it.each(['ready', 'expired', 'failed'])('does nothing once the export is %s', async (state) => {
    const ref = await exports.request(tenant);
    const failed = state === 'failed';
    await runExport(failed ? using(failingStore('ENOSPC')) : exports.deps, ref, FIRST);
    if (state === 'expired') {
      await exports.query(sql`update workspace_exports set state = 'expired' where id = ${ref.id}`);
    }
    const before = [await exports.row(ref), await filesOf(ref), await notices()];
    expect(before[0]).toMatchObject({ state });
    expect(await runExport(exports.deps, ref, { final: true })).toBe('skipped');
    expect([await exports.row(ref), await filesOf(ref), await notices()]).toEqual(before);
  });

  it('writes one log line for an export of another workspace', async () => {
    const other = await exports.tenant(`${tenant.label}-other`);
    const { id } = await exports.request(other);
    const crossed = { workspaceId: tenant.workspaceId, id };
    expect(await runExport(exports.deps, crossed, FIRST)).toBe('skipped');
    expect(exports.logged.filter((line) => line.includes('no open workspace export'))).toHaveLength(
      1,
    );
    expect(await exports.row({ ...crossed })).toMatchObject({ state: 'queued', run_id: null });
  });

  it('refuses a payload it cannot read', async () => {
    const task = workspaceExportTask(exports.deps);
    await task({ workspaceId: 'x' }, {} as JobHelpers);
    expect(exports.logged.join()).toContain('payload is invalid');
  });
});

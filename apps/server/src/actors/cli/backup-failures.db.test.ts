import { randomBytes, randomUUID } from 'node:crypto';
import { mkdir, mkdtemp, open, readdir, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createKeyring } from '@kronaut/credentials';
import { createDatabase, takeSessionLock } from '@kronaut/db';
import { POSTGRES_IMAGE, startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { storedFilesIn } from '@kronaut/media';
import { generateIdentity, identityToRecipient } from 'age-encryption';
import { sql } from 'kysely';
import { pino } from 'pino';
import { Temporal } from 'temporal-polyfill';
import { beforeAll, beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import { deletionLogIn } from '../../infrastructure/deletion-log/log.ts';
import { exportArchive } from './backup/export.ts';
import { importArchive } from './backup/import.ts';
import { readMediaList } from './backup/media-list.ts';
import { writeListedArchive } from './backup/nightly.ts';
import { type PgTools, spawnPgTools } from './backup/pg-tools.ts';
import { listNameOf } from './backup/rotation.ts';
import { runBackup } from './backup/run.ts';
import { dockerLauncher, psql } from './testing.ts';

vi.mock('node:fs/promises', async (original) => {
  const real = await original<typeof import('node:fs/promises')>();
  return { ...real, open: vi.fn(real.open) };
});

const NOW = Temporal.Instant.from('2026-10-01T03:30:00Z');
const KEY = 'ab'.repeat(32);
const pg = spawnPgTools(dockerLauncher(POSTGRES_IMAGE));

let test: TestDatabase;
let dir: string;
let identity: string;
let logs: unknown[];

const logger = pino({}, { write: (line: string) => logs.push(JSON.parse(line)) });
const owner = (statement: string) => psql(POSTGRES_IMAGE, test.ownerUrl, statement);

beforeAll(async () => {
  test = await startTestDatabase();
  const app = createDatabase({ connectionString: test.appUrl });
  await app.withActor({ kind: 'system' }, (trx) =>
    sql`select instance_fence(${randomUUID()}::uuid)`.execute(trx),
  );
  await app.destroy();
  identity = await generateIdentity();
  return () => test.stop();
});

beforeEach(async () => {
  const work = await mkdtemp(join(tmpdir(), 'kronaut-backup-failures-'));
  onTestFinished(() => rm(work, { recursive: true, force: true }));
  dir = join(work, 'backups');
  logs = [];
  await mkdir(dir);
  await storedFilesIn(join(work, 'media')).putUnchecked(KEY, randomBytes(100));
  await writeFile(join(work, 'identity.txt'), `${identity}\n`);
});

const deps = async (tools: PgTools = pg) => ({
  ...{ migrationUrl: test.ownerUrl, recipient: await identityToRecipient(identity), logger },
  ...{ mediaDir: join(dir, '../media'), deletionLog: join(dir, '../deletions.jsonl') },
  ...{ pg: tools, now: NOW },
});

async function restore(archive: string, change: (dbname: string) => Partial<PgTools> = () => ({})) {
  const dbname = `r${randomBytes(6).toString('hex')}`;
  await owner(`create database ${dbname}`);
  const url = new URL(test.ownerUrl);
  url.pathname = `/${dbname}`;
  const target = join(dir, '..', dbname);
  return await importArchive(
    {
      ...{ migrationUrl: url.toString(), mediaDir: target, logger },
      ...{ mediaKeysDir: join(dir, 'no-keys'), lostMediaKeys: [] },
      pg: { ...pg, ...change(dbname) },
      keyring: createKeyring(new Map([[1, randomBytes(32)]])),
      deletionLog: deletionLogIn(`${target}-data`, logger),
    },
    archive,
    join(dir, '../identity.txt'),
  );
}

describe('a backup that fails', () => {
  it.each([
    ['its connection', null, 'terminating connection due to administrator command'],
    ['its connection and the room on the disk', 'ENOSPC', 'ENOSPC'],
  ])('leaves nothing when the dump loses %s', async (_what, thrown, message) => {
    const dump: PgTools['dump'] = async (...args) => {
      await pg.dump(...args);
      await owner(
        `select pg_terminate_backend(pid) from pg_stat_activity where application_name = 'kronaut-export'`,
      );
      if (thrown !== null) throw new Error(thrown);
    };
    await expect(runBackup(await deps({ ...pg, dump }), dir)).rejects.toThrow(message);
    expect(await readdir(dir)).toEqual(['media-copies']);
    expect(await readdir(join(dir, 'media-copies'))).toEqual([]);
  });

  it.each([
    ['takes its list back', false],
    ['leaves its list, once the lock is lost,', true],
  ])('%s when its copies cannot be put in place', async (_what, isLockLost) => {
    for (let shard = 0; shard < 256; shard += 1) {
      const name = shard.toString(16).padStart(2, '0');
      await mkdir(join(dir, 'media-copies'), { recursive: true });
      await writeFile(join(dir, 'media-copies', name), 'in the way');
    }
    const { migrationUrl, recipient, mediaDir, now } = await deps();
    let checks = 0;
    const beforeNaming = async () => {
      checks += 1;
      if (isLockLost && checks > 1) throw new Error('lost');
    };
    const options = { backupDir: dir, last: new Map(), lastRun: null, beforeNaming };
    const written = writeListedArchive(
      { migrationUrl, recipient, mediaDir, now, logger, pg },
      { ...options, freeBytes: async () => 1e9 },
    );
    await expect(written).rejects.toThrow('EEXIST');
    const lists = (await readdir(dir)).filter((name) => name.endsWith('.media'));
    expect(lists).toHaveLength(isLockLost ? 1 : 0);
    expect(await readdir(join(dir, 'media-copies'))).toHaveLength(256);
  });

  it('touches nothing while another run holds the lock', async () => {
    const unfinished = join(dir, 'media-copies', '.new-a');
    await mkdir(unfinished, { recursive: true });
    const lock = await takeSessionLock(test.ownerUrl, 'kronaut_backup');
    try {
      const later = NOW.add({ hours: 24 * 900 });
      await expect(runBackup({ ...(await deps()), now: later }, dir)).rejects.toThrow('running');
    } finally {
      await lock?.release();
    }
    expect(await readdir(join(dir, 'media-copies'))).toEqual(['.new-a']);
  });
});

describe('an import that fails', () => {
  it('says why it cannot read a copy', async () => {
    const archive = await runBackup(await deps(), dir);
    const { copies } = await readMediaList(listNameOf(archive));
    const name = copies.get(KEY)?.name ?? '';
    const copy = join(dir, 'media-copies', name.slice(0, 2), `${name}.age`);
    await rm(copy);
    await symlink(copy, copy);
    await expect(restore(archive)).rejects.toThrow('damaged or unreadable');
    expect(logs).toContainEqual(
      expect.objectContaining({ key: KEY, error: 'ELOOP', msg: 'a media copy cannot be read' }),
    );
  });

  it('says that the database is restored when it goes away right after', async () => {
    const { path } = await exportArchive(await deps(), join(dir, 'full.age'));
    const failing = restore(path, (dbname) => ({
      restore: async (...args) => {
        await pg.restore(...args);
        await owner(`alter database ${dbname} with allow_connections false`);
      },
    }));
    await expect(failing).rejects.toThrow(/could not be read.*not currently accepting connections/);
  });

  it('says why the connection was lost while a query ran', async () => {
    const other = createDatabase({ connectionString: test.ownerUrl });
    onTestFinished(() => other.destroy());
    const source = await deps();
    await other.withActor({ kind: 'cli' }, async (trx) => {
      await sql`lock table instance_state in access exclusive mode`.execute(trx);
      const failing = expect(runBackup(source, dir)).rejects.toThrow('administrator command');
      const cut = () =>
        other.withActor({ kind: 'cli' }, (next) =>
          sql`select pg_terminate_backend(pid) from pg_stat_activity
            where application_name = 'kronaut-export' and wait_event_type = 'Lock'`.execute(next),
        );
      await vi.waitFor(async () => expect((await cut()).rows).toHaveLength(1), 20_000);
      await failing;
    });
  });

  it('says why a copy broke after its check', async () => {
    const archive = await runBackup(await deps(), dir);
    const failing = restore(archive, () => ({
      restore: async (...args) => {
        await pg.restore(...args);
        await rm(join(dir, 'media-copies'), { recursive: true });
      },
    }));
    await expect(failing).rejects.toThrow('damaged or unreadable');
    expect(logs).toContainEqual(expect.objectContaining({ key: KEY, error: 'ENOENT' }));
  });

  it('makes the archive but is no success when a damaged copy cannot be replaced', async () => {
    const first = await runBackup(await deps(), dir);
    const name = (await readMediaList(listNameOf(first))).copies.get(KEY)?.name ?? '';
    const path = join(dir, 'media-copies', name.slice(0, 2), `${name}.age`);
    await rm(path);
    const old = 'kronaut-20261002T013000Z.age';
    await writeFile(join(dir, old), 'x');
    await mkdir(join(path, 'in the way'), { recursive: true });
    const second = runBackup({ ...(await deps()), now: NOW.add({ hours: 24 }) }, dir);
    await expect(second).rejects.toThrow(/kronaut-20261002T033000Z\.age was made.* 1 media file /);
    const left = await readdir(dir);
    expect(left).toContain('kronaut-20261002T033000Z.age');
    expect(left).not.toContain(old);
  });

  it('finds the copies when it opens the archive through a link in another folder', async () => {
    const link = join(dir, '../latest.age');
    await symlink(await runBackup(await deps(), dir), link);
    expect((await restore(link)).manifest.media.files).toBe(1);
  });

  it('blames no stored file when the disk is too full for an export', async () => {
    const store = storedFilesIn(join(dir, '../media'));
    for (const digit of 'cdef') await store.putUnchecked(digit.repeat(64), randomBytes(500_000));
    const real = await vi.importActual<typeof import('node:fs/promises')>('node:fs/promises');
    vi.mocked(open).mockImplementationOnce(async (path, flags, mode) => {
      const handle = await real.open(path, flags, mode);
      const write = handle.write.bind(handle);
      let written = 0;
      const limited = async (bytes: Uint8Array, ...rest: number[]) => {
        written += bytes.byteLength;
        if (written > 1_000_000) throw Object.assign(new Error('full'), { code: 'ENOSPC' });
        return await write(bytes, ...rest);
      };
      return Object.assign(handle, { write: limited, writev: undefined });
    });
    const failing = exportArchive(await deps(), join(dir, 'x.age'));
    await expect(failing).rejects.toMatchObject({ code: 'ENOSPC' });
    expect(logs).not.toContainEqual(expect.objectContaining({ level: 50 }));
  });

  it('restores an archive that only fails to close', async () => {
    const archive = await runBackup(await deps(), dir);
    const real = await vi.importActual<typeof import('node:fs/promises')>('node:fs/promises');
    const closed = vi.fn();
    vi.mocked(open).mockImplementation(async (path, flags, mode) => {
      const handle = await real.open(path, flags, mode);
      if (path !== archive) return handle;
      const close = handle.close.bind(handle);
      const fail = async () => {
        closed();
        await close();
        throw Object.assign(new Error('EIO'), { code: 'EIO' });
      };
      return Object.assign(handle, { close: fail });
    });
    onTestFinished(() => void vi.mocked(open).mockImplementation(real.open));
    expect((await restore(archive)).manifest.media.files).toBe(1);
    expect(closed).toHaveBeenCalled();
  });

  it('compares with the newest list that names a file', async () => {
    const path = join(dir, '../media', KEY.slice(0, 2), KEY);
    await runBackup(await deps(), dir);
    await writeFile(path, randomBytes(100));
    await runBackup({ ...(await deps()), now: NOW.add({ hours: 24 }) }, dir);
    logs = [];
    await runBackup({ ...(await deps()), now: NOW.add({ hours: 48 }) }, dir);
    expect(logs).not.toContainEqual(expect.objectContaining({ key: KEY }));
  });

  it.each(['run', 'export'])('names the stored file that ends a backup, with %s', async (how) => {
    await rm(join(dir, '../media', KEY.slice(0, 2), KEY));
    await mkdir(join(dir, '../media', KEY.slice(0, 2), KEY, 'x'), { recursive: true });
    const source = await deps();
    const failing = how === 'run' ? runBackup(source, dir) : exportArchive(source, join(dir, 'x'));
    await expect(failing).rejects.toThrow();
    expect(logs).toContainEqual(expect.objectContaining({ key: KEY, level: 50 }));
  });

  it('says that the deletion log ended a backup', async () => {
    await writeFile(join(dir, '../deletions.jsonl'), '{"a":1}\n');
    await mkdir(join(dir, 'deletions.jsonl'));
    await expect(runBackup(await deps(), dir)).rejects.toThrow('EISDIR');
    const msg = 'cannot copy the deletion log';
    expect(logs).toContainEqual(expect.objectContaining({ error: 'EISDIR', msg }));
  });

  it('gives the reason when it cannot read the identity file', async () => {
    await rm(join(dir, '../identity.txt'));
    await expect(restore(join(dir, 'none.age'))).rejects.toThrow('identity file: ENOENT');
  });

  it('gives the reason when it cannot open the archive', async () => {
    await expect(restore(join(dir, 'none.age'))).rejects.toThrow('archive file: ENOENT');
  });
});

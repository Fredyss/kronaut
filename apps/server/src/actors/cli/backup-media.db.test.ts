import { randomBytes, randomUUID } from 'node:crypto';
import {
  copyFile,
  cp,
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  rm,
  stat,
  truncate,
  utimes,
  writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createKeyring } from '@kronaut/credentials';
import { createDatabase, type SessionLock, takeSessionLock } from '@kronaut/db';
import { POSTGRES_IMAGE, startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { storedFilesIn } from '@kronaut/media';
import { generateIdentity, identityToRecipient } from 'age-encryption';
import { sql } from 'kysely';
import { pino } from 'pino';
import { Temporal } from 'temporal-polyfill';
import { afterEach, beforeAll, beforeEach, describe, expect, it, onTestFinished } from 'vitest';
import { deletionLogIn } from '../../infrastructure/deletion-log/log.ts';
import { exportArchive } from './backup/export.ts';
import { type ImportDeps, importArchive } from './backup/import.ts';
import { readMediaList } from './backup/media-list.ts';
import { spawnPgTools } from './backup/pg-tools.ts';
import { archiveName, listNameOf } from './backup/rotation.ts';
import { runBackup } from './backup/run.ts';
import { decryptAll, untar } from './testing/archive.ts';
import { dockerLauncher, psql } from './testing.ts';

const START = Temporal.Instant.from('2026-10-01T03:30:00Z');
const KEPT = `${'ab'.repeat(32)}.jpg`;
const ERASED = `${'cd'.repeat(32)}.mp4`;
const LATER = `${'ef'.repeat(32)}.png`;

const CUT_LOCK = `select pg_terminate_backend(pid) from pg_stat_activity where application_name = 'kronaut-lock'`;

const logger = pino({ level: 'silent' });
let logs: unknown[] = [];
const recording = pino({ base: null }, { write: (line: string) => logs.push(JSON.parse(line)) });
const pg = spawnPgTools(dockerLauncher(POSTGRES_IMAGE));

let test: TestDatabase;
let identity: string;
let recipient: string;
let work: string;
let dir: string;
let mediaDir: string;
let identityFile: string;

beforeAll(async () => {
  test = await startTestDatabase();
  const app = createDatabase({ connectionString: test.appUrl });
  await app.withActor({ kind: 'system' }, (trx) =>
    sql`select instance_fence(${randomUUID()}::uuid)`.execute(trx),
  );
  await app.destroy();
  identity = await generateIdentity();
  recipient = await identityToRecipient(identity);
  return () => test.stop();
});

beforeEach(async () => {
  work = await mkdtemp(join(tmpdir(), 'kronaut-backup-media-'));
  dir = join(work, 'backups');
  mediaDir = join(work, 'media');
  identityFile = join(work, 'identity.txt');
  logs = [];
  await mkdir(dir);
  await writeFile(identityFile, `${identity}\n`);
});

afterEach(async () => {
  await rm(work, { recursive: true, force: true });
});

const at = (day: number) => START.add({ hours: 24 * day });

const depsAt = (day: number) => ({
  ...{ migrationUrl: test.ownerUrl, recipient, mediaDir, pg, logger, now: at(day) },
  deletionLog: join(work, 'deletions.jsonl'),
});

const backUp = (day: number) => runBackup(depsAt(day), dir);
const live = () => storedFilesIn(mediaDir);
const erase = (key: string) => rm(join(mediaDir, key.slice(0, 2), key));

async function copyPath(archive: string, key: string): Promise<string> {
  const name = (await readMediaList(listNameOf(archive))).copies.get(key)?.name ?? '';
  expect(name).not.toBe('');
  return join(dir, 'media-copies', name.slice(0, 2), `${name}.age`);
}

const exists = (path: string) =>
  stat(path).then(
    () => true,
    () => false,
  );

async function restore(archive: string, overrides: Partial<ImportDeps> = {}) {
  const dbname = `r${randomBytes(6).toString('hex')}`;
  await psql(POSTGRES_IMAGE, test.ownerUrl, `create database ${dbname}`);
  const url = new URL(test.ownerUrl);
  url.pathname = `/${dbname}`;
  const deps: ImportDeps = {
    ...{ migrationUrl: url.toString(), mediaDir: join(work, dbname), pg, logger },
    ...{ mediaKeysDir: join(work, 'no-keys'), lostMediaKeys: [] },
    keyring: createKeyring(new Map([[1, randomBytes(32)]])),
    deletionLog: deletionLogIn(join(work, `data-${dbname}`), logger),
    ...overrides,
  };
  return { deps, result: importArchive(deps, archive, identityFile) };
}

async function restoredFiles(root: string): Promise<Map<string, Buffer>> {
  const entries = await readdir(root, { recursive: true, withFileTypes: true });
  const files = entries.filter((entry) => entry.isFile());
  const read = files.map(
    async (file) => [file.name, await readFile(join(file.parentPath, file.name))] as const,
  );
  return new Map(await Promise.all(read));
}

async function tables(url: string): Promise<number> {
  const db = createDatabase({ connectionString: url });
  try {
    const { rows } = await db.withActor({ kind: 'cli' }, (trx) =>
      sql<{ n: number }>`select count(*)::int as n from pg_class
        where relnamespace = 'public'::regnamespace and relkind in ('r', 'p')`.execute(trx),
    );
    return rows[0]?.n ?? -1;
  } finally {
    await db.destroy();
  }
}

describe('backups that keep each media file once', () => {
  it('restores every kept day in full from one copy of each file', async () => {
    const [kept, erased, later] = [randomBytes(150_000), randomBytes(90_000), randomBytes(1_000)];
    await live().putUnchecked(KEPT, kept);
    await live().putUnchecked(ERASED, erased);
    const first = await backUp(0);
    await erase(ERASED);
    await live().putUnchecked(LATER, later);
    const second = await backUp(1);

    expect(
      (await readdir(join(dir, 'media-copies'), { recursive: true })).filter((n) => n.length > 60),
    ).toHaveLength(3);
    const inside = await untar(await decryptAll(second, identity));
    expect([...inside.keys()]).toEqual(['db.dump', 'media.jsonl', 'manifest.json']);
    expect(JSON.parse(String(inside.get('manifest.json')))).toMatchObject({
      format: 2,
      media: { files: 2, bytes: 151_000, skipped: 0 },
    });

    for (const [archive, files] of [
      [first, { [KEPT]: kept, [ERASED]: erased }],
      [second, { [KEPT]: kept, [LATER]: later }],
    ] as const) {
      const { deps, result } = await restore(archive);
      expect(await result).toMatchObject({ skippedMedia: 0 });
      expect(await restoredFiles(deps.mediaDir)).toEqual(new Map(Object.entries(files)));
    }
  });

  it('drops an erased file with the last backup that held it, and not before', async () => {
    await live().putUnchecked(KEPT, randomBytes(100));
    await live().putUnchecked(ERASED, randomBytes(100));
    const first = await backUp(0);
    const [kept, erased] = [await copyPath(first, KEPT), await copyPath(first, ERASED)];
    await erase(ERASED);
    let gone = -1;
    for (let day = 1; day <= 40 && gone < 0; day += 1) {
      await backUp(day);
      const listed = await exists(first);
      expect(await exists(erased)).toBe(listed);
      expect(await exists(listNameOf(first))).toBe(listed);
      if (!listed) gone = day;
    }
    expect(gone).toBeGreaterThan(0);
    expect(gone).toBeLessThanOrEqual(35);
    expect(await exists(kept)).toBe(true);
  });

  it('refuses before it restores anything when copies are missing or damaged, unless told to go on', async () => {
    const good = randomBytes(100);
    await live().putUnchecked(KEPT, good);
    await live().putUnchecked(ERASED, randomBytes(100));
    await live().putUnchecked(LATER, randomBytes(100));
    const archive = await backUp(0);
    await rm(await copyPath(archive, ERASED));
    await truncate(await copyPath(archive, LATER), 230);

    const refused = await restore(archive);
    await expect(refused.result).rejects.toThrow('2 of 3 media files of this backup are missing');
    expect(await tables(refused.deps.migrationUrl)).toBe(0);
    expect(await exists(refused.deps.mediaDir)).toBe(false);

    const alone = join(work, 'alone.age');
    await copyFile(archive, alone);
    await expect((await restore(alone)).result).rejects.toThrow('3 of 3 media files');

    const { deps, result } = await restore(archive, { skipDamagedMedia: true });
    expect(await result).toMatchObject({ skippedMedia: 2 });
    expect(await restoredFiles(deps.mediaDir)).toEqual(new Map([[KEPT, good]]));
  });

  it('goes on without a copy that breaks after its check, only when told to', async () => {
    const good = randomBytes(100);
    await live().putUnchecked(KEPT, good);
    await live().putUnchecked(ERASED, randomBytes(100));
    const archive = await backUp(0);
    const path = await copyPath(archive, ERASED);
    const sealed = await readFile(path);
    const breaking: typeof pg = {
      ...pg,
      restore: async (...args) => {
        await pg.restore(...args);
        await rm(path);
      },
    };
    const refused = await restore(archive, { pg: breaking });
    await expect(refused.result).rejects.toThrow(
      /copying media failed: 1 of 2 media files .* add --skip-damaged-media/,
    );
    await writeFile(path, sealed);
    const { deps, result } = await restore(archive, { pg: breaking, skipDamagedMedia: true });
    expect(await result).toMatchObject({ skippedMedia: 1 });
    expect(await restoredFiles(deps.mediaDir)).toEqual(new Map([[KEPT, good]]));
  });

  it.each([
    ['a nightly archive', () => backUp(0)],
    ['a complete one', async () => (await exportArchive(depsAt(0), join(dir, 'full.age'))).path],
  ])('logs which file of %s it could not restore, and why', async (_kind, make) => {
    await live().putUnchecked(KEPT, randomBytes(100));
    let target = '';
    const blocking: typeof pg = {
      ...pg,
      restore: async (...args) => {
        await pg.restore(...args);
        await writeFile(target, 'a file where the folder belongs');
      },
    };
    const { deps, result } = await restore(await make(), { pg: blocking, logger: recording });
    target = deps.mediaDir;
    await expect(result).rejects.toThrow('copying media failed');
    expect(logs).toContainEqual(
      expect.objectContaining({
        ...{ level: 50, key: KEPT, msg: 'cannot restore a media file' },
        error: expect.stringMatching(/^(ENOTDIR|EEXIST)$/),
      }),
    );
  });

  it('finds damaged copies also when backups run on one weekday only', async () => {
    const keys = Array.from({ length: 12 }, (_, i) => i.toString(16).repeat(64));
    for (const key of keys) await live().putUnchecked(key, randomBytes(100));
    const first = await backUp(0);
    for (const key of keys) {
      const path = await copyPath(first, key);
      await writeFile(path, (await readFile(path)).fill(0, 200));
    }
    await backUp(7);
    expect(await (await restore(first)).result).toMatchObject({ skippedMedia: 0 });
  });

  it('names a complete archive from a wrong clock that stops the clean-up', async () => {
    const archives = [archiveName(at(400))];
    await exportArchive(depsAt(400), join(dir, ...archives));
    await runBackup({ ...depsAt(0), logger: recording }, dir);
    const msg = (text: string) => ({ archives, msg: expect.stringContaining(text) });
    expect(logs.slice(1)).toMatchObject([msg('date in the future'), msg('no readable list')]);
  });

  it('starts no copy without room for all of them, and needs none when nothing is new', async () => {
    await live().putUnchecked(KEPT, randomBytes(5_000_000));
    const full = { freeBytes: async () => 8_000_000 };
    await expect(runBackup({ ...depsAt(0), ...full }, dir)).rejects.toThrow('not enough free disk');
    expect(await readdir(dir, { recursive: true })).toEqual(['media-copies']);
    await backUp(0);
    const second = await runBackup({ ...depsAt(1), ...full }, dir);
    const none = { freeBytes: async () => 1000 };
    await expect(runBackup({ ...depsAt(2), ...none }, dir)).rejects.toThrow('not enough free disk');
    await rm(await copyPath(second, KEPT));
    await expect(runBackup({ ...depsAt(2), ...full }, dir)).rejects.toThrow('not enough free disk');
  });

  it('gives the space of its copies back when it fails, and keeps those of older backups', async () => {
    await live().putUnchecked(KEPT, randomBytes(100));
    const first = await backUp(0);
    await live().putUnchecked(ERASED, randomBytes(100));
    await mkdir(join(mediaDir, 'ff', 'ff'.repeat(32)), { recursive: true });
    const before = (await readdir(dir, { recursive: true })).sort();
    await expect(backUp(1)).rejects.toThrow('not a regular file');
    expect((await readdir(dir, { recursive: true })).sort()).toEqual(before);
    expect(await exists(await copyPath(first, KEPT))).toBe(true);
  });

  it('clears what a killed run left behind', async () => {
    const left = join(dir, 'media-copies', '.new-killed');
    await mkdir(left, { recursive: true });
    const dead = join(dir, `${archiveName(at(-1))}.partial`);
    const fresh = join(dir, `${archiveName(at(-2))}.partial`);
    await writeFile(dead, 'x');
    await writeFile(fresh, 'x');
    const hourAgo = at(0).subtract({ minutes: 61 }).epochMilliseconds / 1000;
    await utimes(dead, hourAgo, hourAgo);
    const justNow = at(0).subtract({ minutes: 5 }).epochMilliseconds / 1000;
    await utimes(fresh, justNow, justNow);
    await backUp(0);
    expect(await exists(left)).toBe(false);
    expect(await exists(dead)).toBe(false);
    expect(await exists(fresh)).toBe(true);
  });

  it('leaves the partial file of an export alone while its work dir is there', async () => {
    const partial = join(dir, `${archiveName(at(-1))}.partial`);
    await writeFile(partial, '');
    const hourAgo = at(0).subtract({ minutes: 61 }).epochMilliseconds / 1000;
    await utimes(partial, hourAgo, hourAgo);
    const workDir = join(dir, '.kronaut-export-dumping');
    await mkdir(workDir);
    await utimes(workDir, hourAgo + 3600, hourAgo + 3600);
    await backUp(0);
    expect(await exists(partial)).toBe(true);
  });

  it('keeps backups out while an import still needs the copies', async () => {
    await live().putUnchecked(KEPT, randomBytes(100));
    const archive = await backUp(0);
    let url = '';
    let backup: Promise<unknown> | undefined;
    const beside: typeof pg = {
      ...pg,
      restore: async (...args) => {
        await pg.restore(...args);
        backup = runBackup({ ...depsAt(40), migrationUrl: url }, dir);
        await backup.catch(() => undefined);
      },
    };
    const { deps, result } = await restore(archive, { pg: beside });
    url = deps.migrationUrl;
    await result;
    await expect(backup).rejects.toThrow('an import is still running');
    expect((await restoredFiles(deps.mediaDir)).size).toBe(1);
  });

  it('restores nothing when its lock was lost while it checked the copies', async () => {
    await live().putUnchecked(KEPT, randomBytes(100));
    const archive = await backUp(0);
    const cut: typeof pg = {
      ...pg,
      version: async (tool) => {
        if (tool === 'psql') await psql(POSTGRES_IMAGE, test.ownerUrl, CUT_LOCK);
        return await pg.version(tool);
      },
    };
    const { deps, result } = await restore(archive, { pg: cut });
    await expect(result).rejects.toThrow('connection to the database was lost');
    expect(await tables(deps.migrationUrl)).toBe(0);
  });

  it('goes on after the database is restored, and takes a lost lock again when it is free', async () => {
    const bytes = randomBytes(100);
    await live().putUnchecked(KEPT, bytes);
    const archive = await backUp(0);
    for (const isTaken of [false, true]) {
      let url = '';
      let other: SessionLock | null = null;
      const cut: typeof pg = {
        ...pg,
        restore: async (...args) => {
          await pg.restore(...args);
          await psql(POSTGRES_IMAGE, test.ownerUrl, CUT_LOCK);
          if (isTaken) other = await takeSessionLock(url, 'kronaut_backup');
        },
      };
      const { deps, result } = await restore(archive, { pg: cut });
      url = deps.migrationUrl;
      expect(await result).toMatchObject({ skippedMedia: 0 });
      expect(await restoredFiles(deps.mediaDir)).toEqual(new Map([[KEPT, bytes]]));
      await (other as SessionLock | null)?.release();
    }
  });

  it('knows its copies also after a wrong clock and after a kill before the archive had its name', async () => {
    const full = { freeBytes: async () => 8_000_000 };
    await live().putUnchecked(KEPT, randomBytes(5_000_000));
    const wrong = await backUp(1500);
    await runBackup({ ...depsAt(0), ...full }, dir);
    await live().putUnchecked(LATER, randomBytes(5_000_000));
    const second = await backUp(1);
    await rm(second);
    const copy = await stat(await copyPath(second, LATER));
    const third = await runBackup({ ...depsAt(2), ...full }, dir);
    expect((await stat(await copyPath(third, LATER))).ino).toBe(copy.ino);
    expect(await exists(wrong)).toBe(true);
    expect(await exists(listNameOf(second))).toBe(false);
  });

  it('copies the deletion log also when the database is away', async () => {
    const log = join(work, 'deletions.jsonl');
    await writeFile(log, '{"a":1}\n');
    const away = { ...depsAt(0), migrationUrl: 'postgres://nobody@127.0.0.1:1/none' };
    await expect(runBackup(away, dir)).rejects.toThrow('ECONNREFUSED');
    expect(await readFile(join(dir, 'deletions.jsonl'), 'utf8')).toBe('{"a":1}\n');
  });

  it('restores from a copy of the whole directory elsewhere', async () => {
    const bytes = randomBytes(100);
    await live().putUnchecked(KEPT, bytes);
    const archive = await backUp(0);
    const elsewhere = join(work, 'elsewhere');
    await cp(dir, elsewhere, { recursive: true });
    await rm(dir, { recursive: true });
    const { deps, result } = await restore(archive.replace(dir, elsewhere));
    await result;
    expect(await restoredFiles(deps.mediaDir)).toEqual(new Map([[KEPT, bytes]]));
  });

  it('leaves the stored files alone when the backups go into the data directory itself', async () => {
    const [bytes, key] = [randomBytes(100), 'ab'.repeat(32)];
    await live().putUnchecked(key, bytes);
    const uploading = join(mediaDir, '.tmp', 'upload');
    await writeFile(uploading, 'half');
    await runBackup(depsAt(0), work);
    await runBackup(depsAt(1), work);
    expect(await restoredFiles(mediaDir)).toEqual(
      new Map([
        [key, bytes],
        ['upload', Buffer.from('half')],
      ]),
    );
  });

  it('removes no copy while a kept backup has no readable list', async () => {
    await live().putUnchecked(ERASED, randomBytes(100));
    const old = join(dir, archiveName(at(0)));
    await exportArchive(depsAt(0), old);
    const first = await backUp(1);
    const erased = await copyPath(first, ERASED);
    await erase(ERASED);
    await rm(first);
    await backUp(2);
    expect(await exists(erased)).toBe(true);
    await rm(old);
    const damaged = await backUp(3);
    const list = await readFile(listNameOf(damaged));
    await live().putUnchecked(LATER, randomBytes(100));
    await writeFile(listNameOf(damaged), list.subarray(0, 40));
    await writeFile(erased, 'x').catch(() =>
      mkdir(join(erased, '..')).then(() => writeFile(erased, 'x')),
    );
    await backUp(4);
    expect(await exists(erased)).toBe(true);
    await rm(damaged);
    await backUp(5);
    expect(await exists(erased)).toBe(false);
  });

  it('still makes and restores one complete file with export', async () => {
    const bytes = randomBytes(70_000);
    await live().putUnchecked(KEPT, bytes);
    const { path, manifest } = await exportArchive(depsAt(0), join(work, 'full.age'));
    expect(manifest.format).toBe(1);
    const { deps, result } = await restore(path);
    await result;
    expect(await restoredFiles(deps.mediaDir)).toEqual(new Map([[KEPT, bytes]]));
  });

  it('runs one backup at a time and leaves nothing behind when it is refused', async () => {
    const lock = await takeSessionLock(test.ownerUrl, 'kronaut_backup');
    onTestFinished(() => lock?.release());
    await expect(backUp(0)).rejects.toThrow('another backup or an import is still running');
    expect(await readdir(dir)).toEqual([]);
    await lock?.release();
    await backUp(0);
  });

  it('names no archive and removes nothing once it lost its lock', async () => {
    await live().putUnchecked(KEPT, randomBytes(100));
    const cut: typeof pg = {
      ...pg,
      dump: async (...args) => {
        await pg.dump(...args);
        await psql(POSTGRES_IMAGE, test.ownerUrl, CUT_LOCK);
      },
    };
    await expect(runBackup({ ...depsAt(0), pg: cut }, dir)).rejects.toThrow(
      'connection to the database was lost',
    );
    expect(await readdir(dir)).toEqual(['media-copies']);
    await backUp(0);
  });
});

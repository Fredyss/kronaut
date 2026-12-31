import { readdir, rename, rm, stat, writeFile } from 'node:fs/promises';
import { basename, join, resolve } from 'node:path';
import { takeSessionLock } from '@kronaut/db';
import type { Logger } from 'pino';
import type { Temporal } from 'temporal-polyfill';
import { copyNewLines } from '../../../infrastructure/deletion-log/copy.ts';
import { DELETIONS_FILE } from '../../../infrastructure/deletion-log/lines.ts';
import { CommandError } from '../errors.ts';
import { isErrno } from './archive-file.ts';
import type { ExportDeps } from './export.ts';
import { clearUnfinishedCopies, removeCopiesExcept } from './media-copies.ts';
import { type MediaList, readMediaList } from './media-list.ts';
import { writeListedArchive } from './nightly.ts';
import { listNameOf, planRotation } from './rotation.ts';
import { type BackupStatus, describeError } from './schedule.ts';

const STATUS_FILE = 'last-backup.json';

const WORK_DIR = /^\.kronaut-export-/;
const WORK_DIR_MAX_AGE_MS = 60 * 60 * 1000;
const PARTIAL_SUFFIX = '.partial';

type Fresh = (mtimeMs: number) => boolean;

export async function listBackupNames(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true });
  return entries.filter((entry) => entry.isFile()).map((entry) => entry.name);
}

async function lastChangeMs(path: string): Promise<number> {
  const names = await readdir(path);
  const paths = [path, ...names.map((name) => join(path, name))];
  const times = await Promise.all(paths.map(async (entry) => (await stat(entry)).mtimeMs));
  return Math.max(...times);
}

async function exportWriting(
  dir: string,
  names: readonly string[],
  isFresh: Fresh,
): Promise<boolean> {
  for (const name of names) {
    if (name.endsWith(PARTIAL_SUFFIX) && isFresh((await stat(join(dir, name))).mtimeMs))
      return true;
  }
  return false;
}

async function removeIfStale(path: string, isFresh: Fresh, logger: Logger): Promise<void> {
  try {
    if (isFresh(await lastChangeMs(path))) return;
    await rm(path, { recursive: true, force: true });
    logger.warn({ dir: basename(path) }, 'removed the work dir of an interrupted backup');
  } catch (err) {
    logger.error({ dir: basename(path), error: describeError(err) }, 'cannot remove a work dir');
  }
}

// an export killed before its cleanup leaves a plaintext pg_dump in its work dir
export async function removeStaleWorkDirs(
  dir: string,
  now: Temporal.Instant,
  logger: Logger,
): Promise<void> {
  const isFresh: Fresh = (mtimeMs) => now.epochMilliseconds - mtimeMs < WORK_DIR_MAX_AGE_MS;
  try {
    const entries = await readdir(dir, { withFileTypes: true });
    const files = entries.filter((entry) => entry.isFile()).map((entry) => entry.name);
    if (await exportWriting(dir, files, isFresh)) return;
    for (const entry of entries) {
      if (entry.isDirectory() && WORK_DIR.test(entry.name)) {
        await removeIfStale(join(dir, entry.name), isFresh, logger);
      }
    }
  } catch (err) {
    logger.error({ error: describeError(err) }, 'cannot clean up interrupted backups');
  }
}

type Held = () => Promise<void>;

async function readList(deps: ExportDeps, path: string): Promise<MediaList | null> {
  try {
    return await readMediaList(path);
  } catch (err) {
    if (isErrno(err, 'ENOENT')) return null;
    deps.logger.warn(
      { file: basename(path), error: describeError(err) },
      'cannot read the media list of a backup',
    );
    return null;
  }
}

async function newestList(deps: ExportDeps, dir: string): Promise<MediaList | null> {
  const names = await listBackupNames(dir);
  const present = new Set(names);
  for (const archive of planRotation(names, deps.now).keep) {
    const name = listNameOf(archive);
    if (!present.has(name)) continue;
    const list = await readList(deps, join(dir, name));
    if (list !== null) return list;
  }
  return null;
}

// The server can't look into an archive, so while one has no readable list, any copy may belong to it.
async function neededCopies(
  deps: ExportDeps,
  dir: string,
  archives: readonly string[],
): Promise<Set<string> | null> {
  const needed = new Set<string>();
  for (const archive of archives) {
    const list = await readList(deps, join(dir, listNameOf(archive)));
    if (list === null) return null;
    for (const copy of list.copies.values()) needed.add(copy.name);
  }
  return needed;
}

async function rotate(deps: ExportDeps, dir: string, requireLock: Held): Promise<void> {
  const { keep, remove } = planRotation(await listBackupNames(dir), deps.now);
  await requireLock();
  for (const name of remove) await rm(join(dir, name), { force: true });
  if (remove.length > 0) deps.logger.info({ removed: remove }, 'old backups removed');
  const needed = await neededCopies(deps, dir, keep);
  if (needed === null) {
    deps.logger.warn('no media copies removed: a kept backup has no readable list of its media');
    return;
  }
  await requireLock();
  const copies = await removeCopiesExcept(dir, needed);
  if (copies > 0) deps.logger.info({ copies }, 'media copies no backup needs removed');
}

export interface BackupDeps extends ExportDeps {
  readonly deletionLog: string;
}

// Rotation leaves this file alone: it must outlive every archive that still holds what was deleted.
async function copyDeletionLog({ deletionLog, logger }: BackupDeps, dir: string): Promise<void> {
  const added = await copyNewLines(deletionLog, join(dir, DELETIONS_FILE));
  if (added > 0) logger.info({ added }, 'deletion log copied');
}

async function backUp(deps: BackupDeps, dir: string, requireLock: Held): Promise<string> {
  await removeStaleWorkDirs(dir, deps.now, deps.logger);
  await clearUnfinishedCopies(dir);
  await copyDeletionLog(deps, dir);
  const { path } = await writeListedArchive(deps, {
    backupDir: dir,
    last: await newestList(deps, dir),
    beforeNaming: requireLock,
  });
  try {
    await rotate(deps, dir, requireLock);
  } catch (err) {
    deps.logger.error({ error: describeError(err) }, 'backup rotation failed');
  }
  return path;
}

// Two runs at once would remove copies the other one is about to list.
export async function runBackup(deps: BackupDeps, dir: string): Promise<string> {
  const lock = await takeSessionLock(deps.migrationUrl, 'kronaut_backup');
  if (lock === null) throw new CommandError((m) => m.backup_running({}));
  try {
    return await backUp(deps, resolve(dir), async () => {
      if (!(await lock.held())) throw new CommandError((m) => m.backup_lock_lost({}));
    });
  } finally {
    await lock.release();
  }
}

export async function writeStatus(dir: string, status: BackupStatus): Promise<void> {
  const target = join(resolve(dir), STATUS_FILE);
  const temp = `${target}.tmp`;
  await writeFile(temp, `${JSON.stringify(status)}\n`, { mode: 0o644 });
  await rename(temp, target);
}

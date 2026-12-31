import { readdir, rename, rm, stat, writeFile } from 'node:fs/promises';
import { basename, join, resolve } from 'node:path';
import type { SessionLock } from '@kronaut/db';
import type { Logger } from 'pino';
import type { Temporal } from 'temporal-polyfill';
import { copyNewLines } from '../../../infrastructure/deletion-log/copy.ts';
import { DELETIONS_FILE } from '../../../infrastructure/deletion-log/lines.ts';
import { freeBytes } from '../../../infrastructure/disk/free-bytes.ts';
import { CommandError } from '../errors.ts';
import { isErrno } from './archive-file.ts';
import type { ExportDeps } from './export.ts';
import { requireHeld, takeBackupLock } from './lock.ts';
import { clearUnfinishedCopies, removeCopiesExcept } from './media-copies.ts';
import { type MediaCopy, type MediaList, readMediaList } from './media-list.ts';
import { type NightlyOptions, writeListedArchive } from './nightly.ts';
import { tryRemove } from './removal.ts';
import {
  fromFuture,
  isPartialArchive,
  listNameOf,
  listsNewestFirst,
  madeAt,
  planRotation,
} from './rotation.ts';
import { type BackupStatus, describeError } from './schedule.ts';

const STATUS_FILE = 'last-backup.json';

const WORK_DIR = /^\.kronaut-export-/;
const WORK_DIR_MAX_AGE_MS = 60 * 60 * 1000;
const CLOSED_WORK_DIR_MAX_AGE_MS = 24 * WORK_DIR_MAX_AGE_MS;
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
type RotationDeps = Pick<ExportDeps, 'logger' | 'now'>;

async function readList(deps: RotationDeps, path: string): Promise<MediaList | null> {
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

type Known = Pick<NightlyOptions, 'last' | 'lastRun'>;

async function knownCopies(deps: ExportDeps, dir: string): Promise<Known> {
  const known = new Map<string, MediaCopy>();
  let lastRun: Temporal.Instant | null = null;
  for (const name of listsNewestFirst(await listBackupNames(dir), deps.now)) {
    const list = await readList(deps, join(dir, name));
    if (list?.recipient !== deps.recipient) continue;
    lastRun ??= madeAt(name);
    for (const [key, copy] of list.copies) if (!known.has(key)) known.set(key, copy);
  }
  return { last: known, lastRun };
}

interface Needed {
  readonly needed: ReadonlySet<string>;
  readonly withoutList: readonly string[];
}

// The server can't look into an archive, so while one has no readable list, any copy may belong to it.
async function neededCopies(
  deps: RotationDeps,
  dir: string,
  archives: readonly string[],
): Promise<Needed> {
  const needed = new Set<string>();
  const withoutList: string[] = [];
  for (const archive of archives) {
    const list = await readList(deps, join(dir, listNameOf(archive)));
    if (list === null) withoutList.push(archive);
    for (const copy of list?.copies.values() ?? []) needed.add(copy.name);
  }
  return { needed, withoutList };
}

// One of another user can't be looked into. Then only its own date is known, which stands still during a dump.
async function isInUse(workDir: string, now: Temporal.Instant): Promise<boolean> {
  const age = (mtimeMs: number) => now.epochMilliseconds - mtimeMs;
  try {
    return age(await lastChangeMs(workDir)) < WORK_DIR_MAX_AGE_MS;
  } catch {
    const found = await stat(workDir).catch(() => null);
    return found !== null && age(found.mtimeMs) < CLOSED_WORK_DIR_MAX_AGE_MS;
  }
}

// Whoever holds the lock knows that no backup is writing, but an export may be. While it dumps the database only its
// work dir changes.
async function removeDeadPartials(
  dir: string,
  now: Temporal.Instant,
  logger: Logger,
): Promise<void> {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (!entry.isDirectory() || !WORK_DIR.test(entry.name)) continue;
    if (await isInUse(join(dir, entry.name), now)) return;
  }
  for (const name of await listBackupNames(dir)) {
    if (!isPartialArchive(name)) continue;
    const found = await stat(join(dir, name)).catch(() => null);
    if (found !== null && now.epochMilliseconds - found.mtimeMs >= WORK_DIR_MAX_AGE_MS) {
      await tryRemove(join(dir, name), logger);
    }
  }
}

export async function rotate(deps: RotationDeps, dir: string, requireLock: Held): Promise<void> {
  const { keep, remove } = planRotation(await listBackupNames(dir));
  await requireLock();
  const removed: string[] = [];
  for (const name of remove) {
    if (await tryRemove(join(dir, name), deps.logger)) removed.push(name);
  }
  if (removed.length > 0) deps.logger.info({ removed }, 'old backups removed');
  const future = fromFuture(keep, deps.now);
  if (future.length > 0) {
    deps.logger.warn({ archives: future }, 'a kept backup has a date in the future');
  }
  const { needed, withoutList } = await neededCopies(deps, dir, keep);
  if (withoutList.length > 0) {
    deps.logger.warn(
      { archives: withoutList },
      'no media copies removed: a kept backup has no readable list of its media',
    );
    return;
  }
  const copies = await removeCopiesExcept(dir, needed, requireLock, deps.logger);
  if (copies > 0) deps.logger.info({ copies }, 'media copies no backup needs removed');
}

export interface BackupDeps extends ExportDeps {
  readonly deletionLog: string;
  readonly freeBytes?: typeof freeBytes;
}

// Rotation leaves this file alone: it must outlive every archive that still holds what was deleted.
async function copyDeletionLog({ deletionLog, logger }: BackupDeps, dir: string): Promise<void> {
  const added = await copyNewLines(deletionLog, join(dir, DELETIONS_FILE));
  if (added > 0) logger.info({ added }, 'deletion log copied');
}

export async function clearLeftovers(
  dir: string,
  now: Temporal.Instant,
  logger: Logger,
): Promise<void> {
  const steps = [
    () => clearUnfinishedCopies(dir, logger),
    () => removeDeadPartials(dir, now, logger),
  ];
  for (const clear of steps) {
    try {
      await clear();
    } catch (err) {
      logger.error({ error: describeError(err) }, 'cannot clean up interrupted backups');
    }
  }
}

async function backUp(deps: BackupDeps, dir: string, requireLock: Held): Promise<string> {
  await clearLeftovers(dir, deps.now, deps.logger);
  const { path } = await writeListedArchive(deps, {
    backupDir: dir,
    ...(await knownCopies(deps, dir)),
    beforeNaming: requireLock,
    freeBytes: () => (deps.freeBytes ?? freeBytes)(dir),
  });
  try {
    await rotate(deps, dir, requireLock);
  } catch (err) {
    deps.logger.error({ error: describeError(err) }, 'backup rotation failed');
  }
  return path;
}

async function workWithoutDatabase(deps: BackupDeps, dir: string): Promise<void> {
  await removeStaleWorkDirs(dir, deps.now, deps.logger);
  await copyDeletionLog(deps, dir);
}

// Two runs at once would remove copies the other one is about to list.
async function lockOut(deps: BackupDeps, dir: string): Promise<SessionLock> {
  try {
    return await takeBackupLock(deps.migrationUrl);
  } catch (err) {
    if (!(err instanceof CommandError)) await workWithoutDatabase(deps, dir);
    throw err;
  }
}

export async function runBackup(deps: BackupDeps, to: string): Promise<string> {
  const dir = resolve(to);
  const lock = await lockOut(deps, dir);
  try {
    await workWithoutDatabase(deps, dir);
    return await backUp(deps, dir, () => requireHeld(lock));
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

import { readdir, rm, stat } from 'node:fs/promises';
import { basename, join } from 'node:path';
import type { Logger } from 'pino';
import type { Temporal } from 'temporal-polyfill';
import { clearUnfinishedCopies, unfinishedCopies } from './media-copies.ts';
import { tryRemove } from './removal.ts';
import { isPartialArchive } from './rotation.ts';
import { describeError } from './schedule.ts';

const WORK_DIR = /^\.kronaut-export-/;
const WORK_DIR_MAX_AGE_MS = 60 * 60 * 1000;
const CLOSED_WORK_DIR_MAX_AGE_MS = 24 * WORK_DIR_MAX_AGE_MS;
const PARTIAL_SUFFIX = '.partial';

type Fresh = (mtimeMs: number) => boolean;

// A date far in the future comes from a wrong clock and says nothing about a run that is on.

const freshAt =
  (now: Temporal.Instant, maxAgeMs = WORK_DIR_MAX_AGE_MS): Fresh =>
  (mtimeMs) =>
    Math.abs(now.epochMilliseconds - mtimeMs) < maxAgeMs;

export async function listBackupNames(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true });
  return entries.filter((entry) => entry.isFile()).map((entry) => entry.name);
}

async function hasChanged(path: string, isFresh: Fresh): Promise<boolean> {
  const names = await readdir(path);
  const paths = [path, ...names.map((name) => join(path, name))];
  const times = await Promise.all(paths.map(async (entry) => (await stat(entry)).mtimeMs));
  return times.some(isFresh);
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
    if (await hasChanged(path, isFresh)) return;
    await rm(path, { recursive: true, force: true });
    logger.warn({ dir: basename(path) }, 'removed the work dir of an interrupted backup');
  } catch (err) {
    logger.error({ dir: basename(path), error: describeError(err) }, 'cannot remove a work dir');
  }
}

// an export killed before its cleanup leaves its dump in its work dir
export async function removeStaleWorkDirs(
  dir: string,
  now: Temporal.Instant,
  logger: Logger,
): Promise<void> {
  const isFresh = freshAt(now);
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

// One of another user can't be looked into. Then only its own date is known, which stands still during a dump.
async function isInUse(workDir: string, now: Temporal.Instant): Promise<boolean> {
  try {
    return await hasChanged(workDir, freshAt(now));
  } catch {
    const found = await stat(workDir).catch(() => null);
    return found !== null && freshAt(now, CLOSED_WORK_DIR_MAX_AGE_MS)(found.mtimeMs);
  }
}

async function workDirs(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true });
  return entries
    .filter((entry) => entry.isDirectory() && WORK_DIR.test(entry.name))
    .map((entry) => join(dir, entry.name));
}

async function anyInUse(dirs: readonly string[], now: Temporal.Instant): Promise<boolean> {
  for (const dir of dirs) if (await isInUse(dir, now)) return true;
  return false;
}

// Whoever holds the lock knows that no backup is writing, but an export may be. While it dumps the database only its
// work dir changes.
async function removeDeadPartials(
  dir: string,
  now: Temporal.Instant,
  logger: Logger,
): Promise<void> {
  if (await anyInUse(await workDirs(dir), now)) return;
  const isFresh = freshAt(now);
  for (const name of await listBackupNames(dir)) {
    if (!isPartialArchive(name)) continue;
    const found = await stat(join(dir, name)).catch(() => null);
    if (found !== null && !isFresh(found.mtimeMs)) {
      await tryRemove(join(dir, name), logger);
    }
  }
}

export interface Leftovers {
  readonly now: Temporal.Instant;
  readonly logger: Logger;
  readonly holdsLock?: true;
}

// Without the lock a backup may be on, and it always changes one of these.
async function mayBeRunning(dir: string, now: Temporal.Instant): Promise<boolean> {
  if (await exportWriting(dir, await listBackupNames(dir), freshAt(now))) return true;
  return await anyInUse([...(await workDirs(dir)), ...(await unfinishedCopies(dir))], now);
}

export async function clearLeftovers(
  dir: string,
  { now, logger, holdsLock }: Leftovers,
): Promise<void> {
  const steps = [
    () => removeStaleWorkDirs(dir, now, logger),
    () => clearUnfinishedCopies(dir, logger),
    () => removeDeadPartials(dir, now, logger),
  ];
  try {
    if (!holdsLock && (await mayBeRunning(dir, now))) return;
  } catch (err) {
    logger.error({ error: describeError(err) }, 'cannot clean up interrupted backups');
    return;
  }
  for (const clear of steps) {
    try {
      await clear();
    } catch (err) {
      logger.error({ error: describeError(err) }, 'cannot clean up interrupted backups');
    }
  }
}

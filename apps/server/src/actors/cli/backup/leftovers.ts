import { open, readdir, rm, stat } from 'node:fs/promises';
import { basename, join } from 'node:path';
import type { Logger } from 'pino';
import { Temporal } from 'temporal-polyfill';
import { unfinishedCopies } from './media-copies.ts';
import { remove, tryRemove } from './removal.ts';
import { isPartialArchive } from './rotation.ts';
import { describeError } from './schedule.ts';

const WORK_DIR = /^\.kronaut-export-/;
const WORK_DIR_MAX_AGE_MS = 60 * 60 * 1000;
const DAY_MS = 24 * WORK_DIR_MAX_AGE_MS;
const PARTIAL_SUFFIX = '.partial';
const CLOCK_FILE = '.kronaut-clock';

type Fresh = (mtimeMs: number) => boolean;

// A date more than a day ahead comes from a wrong clock and says nothing about a run that is on.
const freshAt =
  (now: Temporal.Instant, maxAgeMs = WORK_DIR_MAX_AGE_MS): Fresh =>
  (mtimeMs) => {
    const age = now.epochMilliseconds - mtimeMs;
    return age < maxAgeMs && age > -DAY_MS;
  };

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
    await remove(path);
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
    return found !== null && freshAt(now, DAY_MS)(found.mtimeMs);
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

// The files have their dates from the disk, and the clock of a network disk can be hours off.
async function nowOnDisk(dir: string, now: Temporal.Instant): Promise<Temporal.Instant> {
  const probe = join(dir, CLOCK_FILE);
  await rm(probe, { force: true });
  const started = Temporal.Now.instant().epochMilliseconds;
  // Two clean-ups at once may share the file, as opening it sets its date.
  const handle = await open(probe, 'w', 0o600);
  try {
    return now.add({ milliseconds: Math.round((await handle.stat()).mtimeMs - started) });
  } finally {
    await handle.close();
    await rm(probe, { force: true });
  }
}

// Without the lock a backup may be on, and it always changes one of these.
async function mayBeRunning(
  dir: string,
  copies: readonly string[],
  now: Temporal.Instant,
): Promise<boolean> {
  if (await exportWriting(dir, await listBackupNames(dir), freshAt(now))) return true;
  return await anyInUse([...(await workDirs(dir)), ...copies], now);
}

export async function clearLeftovers(
  dir: string,
  { now: ownNow, logger, holdsLock }: Leftovers,
): Promise<void> {
  const failed = (err: unknown) =>
    logger.error({ error: describeError(err) }, 'cannot clean up interrupted backups');
  let now = ownNow;
  // Listed before the check, so those of a run that starts after it are not among them.
  let copies: string[] = [];
  try {
    now = await nowOnDisk(dir, ownNow).catch((error: unknown) => {
      // A full disk may refuse the file for this, and then the clean-up is needed most.
      if (!holdsLock) throw error;
      return ownNow;
    });
    copies = await unfinishedCopies(dir);
    if (!holdsLock && (await mayBeRunning(dir, copies, now))) return;
  } catch (err) {
    failed(err);
    if (!holdsLock) return;
  }
  await removeStaleWorkDirs(dir, now, logger);
  for (const copy of copies) await tryRemove(copy, logger);
  await removeDeadPartials(dir, now, logger).catch(failed);
}

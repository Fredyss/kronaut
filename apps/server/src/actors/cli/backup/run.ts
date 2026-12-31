import { writeFile } from 'node:fs/promises';
import { basename, join, resolve } from 'node:path';
import type { SessionLock } from '@kronaut/db';
import type { Temporal } from 'temporal-polyfill';
import { copyNewLines } from '../../../infrastructure/deletion-log/copy.ts';
import { DELETIONS_FILE } from '../../../infrastructure/deletion-log/lines.ts';
import { freeBytes } from '../../../infrastructure/disk/free-bytes.ts';
import { CommandError } from '../errors.ts';
import { isErrno, moveFile } from './disk-names.ts';
import type { ExportDeps } from './export.ts';
import { clearLeftovers, type Leftovers, listBackupNames } from './leftovers.ts';
import { requireHeld, takeBackupLock } from './lock.ts';
import { removeCopiesExcept } from './media-copies.ts';
import { type MediaCopy, type MediaList, readMediaList } from './media-list.ts';
import { type NightlyOptions, writeListedArchive } from './nightly.ts';
import { tryRemove } from './removal.ts';
import { fromFuture, listNameOf, listsNewestFirst, madeAt, planRotation } from './rotation.ts';
import { type BackupStatus, describeError, UnsafeBackupError } from './schedule.ts';

const STATUS_FILE = 'last-backup.json';

type Held = () => Promise<void>;
type RotationDeps = Pick<ExportDeps, 'logger' | 'now'>;

async function readList(
  deps: RotationDeps,
  path: string,
  isWanted: Parameters<typeof readMediaList>[1],
): Promise<MediaList | null> {
  try {
    return await readMediaList(path, isWanted);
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

// Several hundred thousand files must fit in memory, so of the older lists only what is new in them is kept.
async function knownCopies(deps: ExportDeps, dir: string): Promise<Known> {
  const known = new Map<string, MediaCopy>();
  let lastRun: Temporal.Instant | null = null;
  for (const name of listsNewestFirst(await listBackupNames(dir), deps.now)) {
    const isNew = (copy: MediaCopy, recipient: string) =>
      recipient === deps.recipient && !known.has(copy.key);
    const list = await readList(deps, join(dir, name), isNew);
    if (list?.recipient !== deps.recipient) continue;
    lastRun ??= madeAt(name);
    for (const [key, copy] of list.copies) known.set(key, copy);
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
    const list = await readList(deps, join(dir, listNameOf(archive)), (copy) => {
      needed.add(copy.name);
      return false;
    });
    if (list === null) withoutList.push(archive);
  }
  return { needed, withoutList };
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
  try {
    const added = await copyNewLines(deletionLog, join(dir, DELETIONS_FILE));
    if (added > 0) logger.info({ added }, 'deletion log copied');
  } catch (error) {
    logger.error({ error: describeError(error) }, 'cannot copy the deletion log');
    throw error;
  }
}

async function backUp(deps: BackupDeps, dir: string, requireLock: Held): Promise<string> {
  const { path, unsafe } = await writeListedArchive(deps, {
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
  if (unsafe > 0) throw new UnsafeBackupError(basename(path), unsafe);
  return path;
}

// Room first: on a full disk the deletion log doesn't fit until the leftovers are gone.
async function workWithoutDatabase(
  deps: BackupDeps,
  dir: string,
  held: Pick<Leftovers, 'holdsLock'> = {},
): Promise<void> {
  await clearLeftovers(dir, { now: deps.now, logger: deps.logger, ...held });
  await copyDeletionLog(deps, dir);
}

// Two runs at once would remove copies the other one is about to list.
async function lockOut(deps: BackupDeps, dir: string): Promise<SessionLock> {
  try {
    return await takeBackupLock(deps.migrationUrl);
  } catch (err) {
    if (err instanceof CommandError) throw err;
    await workWithoutDatabase(deps, dir).catch(() => undefined);
    throw err;
  }
}

export async function runBackup(deps: BackupDeps, to: string): Promise<string> {
  const dir = resolve(to);
  const lock = await lockOut(deps, dir);
  try {
    await workWithoutDatabase(deps, dir, { holdsLock: true });
    return await backUp(deps, dir, () => requireHeld(lock));
  } finally {
    await lock.release();
  }
}

export async function writeStatus(dir: string, status: BackupStatus): Promise<void> {
  const target = join(resolve(dir), STATUS_FILE);
  const temp = `${target}.tmp`;
  await writeFile(temp, `${JSON.stringify(status)}\n`, { mode: 0o644 });
  await moveFile(temp, target);
}

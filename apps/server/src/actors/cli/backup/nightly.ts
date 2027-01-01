import { createReadStream, createWriteStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { toDate } from '@kronaut/core';
import { type FileStat, type StoredFiles, storedFilesIn } from '@kronaut/media';
import type { Logger } from 'pino';
import type { Temporal } from 'temporal-polyfill';
import { DUMP_NAME, LIST_NAME } from './archive.ts';
import { createArchiveFile, type OpenArchive, writeSealedTar } from './archive-file.ts';
import { type HasRoom, requireRoom } from './disk-room.ts';
import { dumpDatabase, mediaKeysNow, mediaRows, type Snapshot } from './dump.ts';
import { addManifest, type ExportDeps, type ExportResult, logDone } from './export.ts';
import { canBeRead, listMedia, logUnreadable } from './live-media.ts';
import { LISTED_FORMAT, type Manifest, type MediaCounts } from './manifest.ts';
import {
  type CopyTarget,
  copyMedia,
  hasCopy,
  hashMedia,
  isIntact,
  type SealedFile,
  sealOf,
  stageCopies,
} from './media-copies.ts';
import { copyName, formatMediaList, type MediaCopy, readMediaList } from './media-list.ts';
import {
  type KnownMedia,
  logTally,
  type MediaRow,
  type OtherBytes,
  otherBytesOf,
  rewrittenSince,
  type Tally,
  withRows,
} from './older-copies.ts';
import { requireMajor } from './pg-tools.ts';
import { archiveName, listNameOf } from './rotation.ts';
import { backupEncrypter } from './seal.ts';

const DAY_MS = 24 * 60 * 60 * 1000;
const READ_EVERY_DAYS = 7;

export interface MediaRun extends CopyTarget {
  readonly backupDir: string;
  readonly files: StoredFiles;
  readonly now: Temporal.Instant;
  readonly logger: Logger;
  // Each one is taken out at its turn: with several hundred thousand files, the end of the run needs their memory.
  readonly last: Map<string, MediaCopy>;
  readonly lastRun: Temporal.Instant | null;
  readonly known: KnownMedia;
  readonly hasRoom: HasRoom;
  readonly replaced: Map<string, { readonly key: string; readonly damaged: boolean }>;
  // The keys the archive has no copy for that is known to be whole.
  readonly unsafe: Set<string>;
}

const dayOf = (at: Temporal.Instant): number => Math.floor(at.epochMilliseconds / DAY_MS);

// Each copy is read in full once a week, a seventh of them each night.
// After days without a run, their turns come too. A last run in the future says nothing, so then all are read.
function readTonight({ name, recheck }: MediaCopy, { now, lastRun }: MediaRun): boolean {
  if (recheck) return true;
  const today = dayOf(now);
  const passed = lastRun === null ? READ_EVERY_DAYS : today - dayOf(lastRun);
  const turns = passed < 0 ? READ_EVERY_DAYS : Math.max(1, passed);
  const turn = Number.parseInt(name.slice(0, 8), 16) % READ_EVERY_DAYS;
  return (today - turn) % READ_EVERY_DAYS < turns;
}

async function holdsSameBytes(
  run: MediaRun,
  last: MediaCopy,
  live: FileStat,
  { isDamaged }: MediaRow,
): Promise<boolean> {
  if (last.bytes !== live.bytes) return false;
  // A file that rots in place keeps its date, so its good copy has to be told from one of the damaged file.
  if (last.mtimeMs === live.mtimeMs && (!isDamaged || last.doubtful)) return true;
  // Each encrypting writes a new header, which is read faster than all of the file.
  if (last.mediaSeal !== undefined && (await sealOf(run.files, last.key)) !== last.mediaSeal) {
    return false;
  }
  const sha256 = await hashMedia(run.files, last.key);
  return sha256 !== null && copyName(run.recipient, last.key, sha256) === last.name;
}

interface Change {
  readonly key: string;
  readonly row: MediaRow;
  readonly last: MediaCopy | undefined;
  readonly whole: boolean;
}

type Made = SealedFile & { readonly replaces: boolean; readonly other: OtherBytes | null };

function noteCopy({ logger }: MediaRun, { key, whole }: Change, made: Made, tally: Tally): void {
  if (made.other === null) return;
  const older = whole
    ? 'older backups keep the copy from before'
    : 'the copy that older backups list is damaged or missing and can’t be made anew';
  if (made.replaces) {
    logger.info({ key }, 'a stored media file has the bytes of an older backup again');
  } else if (made.other === 'damaged') {
    logger.error({ key }, `a stored media file has other bytes than at the last backup; ${older}`);
  } else if (whole) {
    tally[made.other === 'good' ? 'copied' : 'unclear'] += 1;
  } else {
    const how =
      made.other === 'good' ? 'encrypted or put back' : 'put back, uploaded again or damaged';
    logger.warn({ key }, `a stored media file was ${how} since the last backup; ${older}`);
  }
}

// Damage that was there when the copy was made, or that the file's row names by now.
function isDoubtful({ row, last }: Change, made: Made): boolean {
  if (row.isDamaged) return true;
  return made.other === null ? last?.doubtful === true : made.other !== 'good';
}

// A damaged file that can't be read must not cost the backup of the database.
const ifDamaged =
  <T>({ isDamaged }: MediaRow, otherwise: T) =>
  (error: unknown): T => {
    if (!isDamaged) throw error;
    return otherwise;
  };

const UNREAD: FileStat = { bytes: 0, mtimeMs: 0 };

async function newCopy(run: MediaRun, change: Change, live: FileStat, tally: Tally) {
  const { key, row, last } = change;
  if (row.isDamaged && !(await canBeRead(run.files, key))) {
    run.logger.error({ key }, 'a stored media file can’t be read; this backup has no copy of it');
    return null;
  }
  const made = await copyMedia(run, run.files, key);
  if (made === null) return null;
  const damaged = made.name === last?.name;
  // One the last list names counts as there when the disk can't tell. It must not cost the backup of the database.
  const replaces = await hasCopy(run.backupDir, made.name).catch((error: unknown) => {
    if (!damaged) throw error;
    return true;
  });
  if (damaged || replaces) run.replaced.set(made.name, { key, damaged });
  // One with the same name is made anew, and it is logged once it has its place.
  const isOther = last !== undefined && !damaged;
  const other = isOther ? await otherBytesOf(last, made, row, run.known) : null;
  const noted = { ...made, replaces, other };
  noteCopy(run, change, noted, tally);
  return {
    ...{ key, mtimeMs: live.mtimeMs, ...made },
    ...(replaces && { recheck: true as const }),
    ...(isDoubtful(change, noted) && { doubtful: true as const }),
  };
}

async function currentCopy(
  run: MediaRun,
  key: string,
  row: MediaRow,
  tally: Tally,
): Promise<MediaCopy | null> {
  const live = await run.files.stat(key).catch(ifDamaged(row, UNREAD));
  if (live === null) return null;
  const last = run.last.get(key);
  run.last.delete(key);
  if (last === undefined) {
    if (await run.hasRoom(key, live.bytes, false)) {
      return await newCopy(run, { key, row, last, whole: false }, live, tally);
    }
    run.logger.error({ key }, 'not enough free disk space to copy a stored media file');
    run.unsafe.add(key);
    return null;
  }
  const same = await holdsSameBytes(run, last, live, row).catch(ifDamaged(row, false));
  const whole = await isIntact(run.backupDir, last, readTonight(last, run));
  const change = { key, row, last, whole };
  const kept = {
    ...last,
    recheck: undefined,
    ...(same && row.isDamaged && { doubtful: true as const }),
  };
  if (same && whole) return { ...kept, mtimeMs: live.mtimeMs };
  if (whole && row.isDamaged) {
    run.logger.error({ key }, 'a stored media file is damaged; this backup lists its older copy');
    return kept;
  }
  const waits =
    same || !whole
      ? null
      : await rewrittenSince(last, { ...row, mediaSeal: await sealOf(run.files, key) }, run.known);
  if (await run.hasRoom(key, live.bytes, waits !== null)) {
    return await newCopy(run, change, live, tally);
  }
  if (waits !== null) {
    tally[waits] += 1;
    return kept;
  }
  run.unsafe.add(key);
  run.logger.error(
    { key },
    'not enough free disk space to copy a stored media file anew; this backup lists its older copy, which may be damaged or under a lost media key',
  );
  return { ...kept, recheck: true };
}

export async function* copyChangedMedia(
  run: MediaRun,
  counts: MediaCounts,
): AsyncGenerator<MediaCopy> {
  const tally: Tally = { copied: 0, unclear: 0, encrypted: 0, moved: 0 };
  for await (const { key, row } of withRows(await listMedia(run.files, run.logger), run.known)) {
    const copy = await currentCopy(run, key, row, tally).catch(logUnreadable(run.logger, key));
    if (copy === null) {
      counts.skipped += 1;
      continue;
    }
    counts.files += 1;
    counts.bytes += copy.bytes;
    yield copy;
  }
  logTally(run.logger, tally);
}

export interface NightlyOptions {
  readonly backupDir: string;
  readonly last: Map<string, MediaCopy>;
  readonly lastRun: Temporal.Instant | null;
  readonly beforeNaming: () => Promise<void>;
  readonly freeBytes: () => Promise<number>;
}

function knownMedia({ recipient, migrationUrl }: ExportDeps, snapshot: Snapshot): KnownMedia {
  // One can be added while the backup runs. Each that the snapshot doesn't name is asked for once.
  const later = new Map<number, Promise<boolean>>();
  const isThere = async (version: number) => version in (await mediaKeysNow(migrationUrl));
  return {
    recipient,
    async knowsKey(version) {
      if (version in snapshot.mediaKeys) return true;
      const asked = later.get(version) ?? isThere(version);
      later.set(version, asked);
      return await asked;
    },
    rowsOf: async (keys) =>
      snapshot.knowsMediaKeys ? await mediaRows(migrationUrl, keys) : new Map(),
  };
}

export async function writeListedArchive(
  deps: ExportDeps,
  options: NightlyOptions,
): Promise<ExportResult & { readonly unsafe: number }> {
  const { recipient, mediaDir, now, logger } = deps;
  const { backupDir, last, lastRun } = options;
  const encrypter = backupEncrypter(recipient);
  const files = storedFilesIn(mediaDir);
  const name = archiveName(now);
  const unsafe = new Set<string>();

  const write = async ({ handle, workDir }: OpenArchive): Promise<Manifest> => {
    const { snapshot, dump } = await dumpDatabase(deps, join(workDir, DUMP_NAME));
    const hasRoom = await requireRoom(
      { backupDir, files, last, dumpBytes: dump.size, logger },
      options.freeBytes,
    );
    const media: MediaCounts = { files: 0, bytes: 0, skipped: 0 };
    const run: MediaRun = {
      ...{
        backupDir,
        stagingDir: staging.dir,
        recipient,
        encrypter,
        files,
        now,
        logger,
        last,
        lastRun,
        known: knownMedia(deps, snapshot),
        hasRoom,
        replaced: new Map(),
        unsafe,
      },
    };
    const listPath = join(workDir, LIST_NAME);
    await pipeline(
      Readable.from(formatMediaList(recipient, copyChangedMedia(run, media))),
      createWriteStream(listPath, { flags: 'wx', mode: 0o600, flush: true }),
    );
    // Nothing in the archive can be restored without its list, so a list that doesn't open stops the run here.
    await readMediaList(listPath, () => false);
    const written = await writeSealedTar(handle, encrypter, toDate(now), async (add) => {
      await add(DUMP_NAME, dump.size, () => dump.read());
      await add(LIST_NAME, (await stat(listPath)).size, () => createReadStream(listPath));
      return await addManifest(add, deps, snapshot, { format: LISTED_FORMAT, media });
    });
    await options.beforeNaming();
    const to = join(backupDir, listNameOf(name));
    for (const key of await staging.publish({ from: listPath, to }, run.replaced)) unsafe.add(key);
    return written;
  };

  const staging = await stageCopies(backupDir, logger);
  try {
    const { path, result: manifest } = await createArchiveFile(
      join(backupDir, name),
      () => requireMajor(deps.pg, 'pg_dump'),
      write,
      logger,
    );
    const exported = { path, manifest };
    logDone(deps, exported);
    return { ...exported, unsafe: unsafe.size };
  } catch (error) {
    await staging.undo(join(backupDir, name), options.beforeNaming).catch(() => undefined);
    throw error;
  } finally {
    await staging.discard();
  }
}

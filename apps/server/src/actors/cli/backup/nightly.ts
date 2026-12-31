import { createReadStream, createWriteStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { toDate } from '@kronaut/core';
import { createLocalStore, type MediaStore } from '@kronaut/media';
import type { Logger } from 'pino';
import type { Temporal } from 'temporal-polyfill';
import { DUMP_NAME, LIST_NAME } from './archive.ts';
import { createArchiveFile, type OpenArchive, writeSealedTar } from './archive-file.ts';
import { ignoreLateErrors } from './disk-names.ts';
import { type HasRoom, requireRoom } from './disk-room.ts';
import { dumpDatabase } from './dump.ts';
import { addManifest, type ExportDeps, type ExportResult, logDone } from './export.ts';
import { type FileState, listMedia, logUnreadable, mediaState } from './live-media.ts';
import { LISTED_FORMAT, type Manifest, type MediaCounts } from './manifest.ts';
import {
  type CopyTarget,
  copyMedia,
  hasCopy,
  hashMedia,
  isIntact,
  stageCopies,
} from './media-copies.ts';
import { copyName, formatMediaList, type MediaCopy } from './media-list.ts';
import { requireMajor } from './pg-tools.ts';
import { archiveName, listNameOf } from './rotation.ts';
import { backupEncrypter } from './seal.ts';

const DAY_MS = 24 * 60 * 60 * 1000;
const READ_EVERY_DAYS = 7;

export interface MediaRun extends CopyTarget {
  readonly backupDir: string;
  readonly mediaDir: string;
  readonly store: MediaStore;
  readonly now: Temporal.Instant;
  readonly logger: Logger;
  readonly last: ReadonlyMap<string, MediaCopy>;
  readonly lastRun: Temporal.Instant | null;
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

async function holdsSameBytes(run: MediaRun, last: MediaCopy, live: FileState): Promise<boolean> {
  if (last.bytes !== live.bytes) return false;
  if (last.mtimeMs === live.mtimeMs) return true;
  const sha256 = await hashMedia(run.store, last.key);
  return sha256 !== null && copyName(run.recipient, last.key, sha256) === last.name;
}

async function currentCopy(run: MediaRun, key: string): Promise<MediaCopy | null> {
  const live = await mediaState(run.mediaDir, key);
  if (live === null) return null;
  const last = run.last.get(key);
  const same = last !== undefined && (await holdsSameBytes(run, last, live));
  if (same && (await isIntact(run.backupDir, last, readTonight(last, run)))) {
    return { ...last, mtimeMs: live.mtimeMs, recheck: undefined };
  }
  if (!(await run.hasRoom(key, live.bytes))) {
    run.logger.error({ key }, 'not enough free disk space to copy a stored media file anew');
    run.unsafe.add(key);
    return last === undefined ? null : { ...last, recheck: true };
  }
  const sealed = await copyMedia(run, run.store, key);
  if (sealed === null) return null;
  const damaged = sealed.name === last?.name;
  // One the last list names counts as there when the disk can't tell. It must not cost the backup of the database.
  const replaces = await hasCopy(run.backupDir, sealed.name).catch((error: unknown) => {
    if (!damaged) throw error;
    return true;
  });
  if (damaged || replaces) run.replaced.set(sealed.name, { key, damaged });
  if (last !== undefined && !damaged && replaces) {
    run.logger.info({ key }, 'a stored media file has the bytes of an older backup again');
  } else if (last !== undefined && !damaged) {
    run.logger.error(
      { key },
      'a stored media file has other bytes than at the last backup; older backups keep the copy from before',
    );
  }
  return { key, mtimeMs: live.mtimeMs, ...sealed, ...(replaces && { recheck: true }) };
}

export async function* copyChangedMedia(
  run: MediaRun,
  counts: MediaCounts,
): AsyncGenerator<MediaCopy> {
  for (const key of await listMedia(run.mediaDir, run.logger)) {
    const copy = await currentCopy(run, key).catch(logUnreadable(run.logger, key));
    if (copy === null) {
      counts.skipped += 1;
      continue;
    }
    counts.files += 1;
    counts.bytes += copy.bytes;
    yield copy;
  }
}

export interface NightlyOptions {
  readonly backupDir: string;
  readonly last: ReadonlyMap<string, MediaCopy>;
  readonly lastRun: Temporal.Instant | null;
  readonly beforeNaming: () => Promise<void>;
  readonly freeBytes: () => Promise<number>;
}

export async function writeListedArchive(
  deps: ExportDeps,
  options: NightlyOptions,
): Promise<ExportResult & { readonly unsafe: number }> {
  const { recipient, mediaDir, now, logger } = deps;
  const { backupDir, last, lastRun } = options;
  const encrypter = backupEncrypter(recipient);
  const name = archiveName(now);
  const unsafe = new Set<string>();

  const write = async ({ handle, workDir }: OpenArchive): Promise<Manifest> => {
    const { snapshot, dump } = await dumpDatabase(deps, join(workDir, DUMP_NAME));
    const hasRoom = await requireRoom(
      { backupDir, mediaDir, last, dumpBytes: dump.size, logger },
      options.freeBytes,
    );
    const media: MediaCounts = { files: 0, bytes: 0, skipped: 0 };
    const run: MediaRun = {
      ...{
        backupDir,
        stagingDir: staging.dir,
        recipient,
        encrypter,
        mediaDir,
        now,
        logger,
        last,
        lastRun,
        hasRoom,
        replaced: new Map(),
        unsafe,
      },
      store: createLocalStore(mediaDir),
    };
    const listPath = join(workDir, LIST_NAME);
    await pipeline(
      Readable.from(formatMediaList(recipient, copyChangedMedia(run, media))),
      createWriteStream(listPath, { flags: 'wx', mode: 0o600, flush: true }),
    );
    const written = await writeSealedTar(handle, encrypter, toDate(now), async (add) => {
      await add(DUMP_NAME, dump.size, () => dump.read());
      await add(LIST_NAME, (await stat(listPath)).size, () =>
        ignoreLateErrors(createReadStream(listPath)),
      );
      return await addManifest(add, now, snapshot, { format: LISTED_FORMAT, media });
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

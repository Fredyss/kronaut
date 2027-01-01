import { type FileHandle, realpath } from 'node:fs/promises';
import { dirname } from 'node:path';
import { Readable } from 'node:stream';
import type { Keyring } from '@kronaut/credentials';
import { type StoredFiles, storedFilesIn } from '@kronaut/media';
import type { Decrypter } from 'age-encryption';
import type { Logger } from 'pino';
import type { DeletionLog } from '../../../infrastructure/deletion-log/log.ts';
import { type CliText, CommandError } from '../errors.ts';
import { ArchiveError } from './archive.ts';
import { type ImportLock, takeImportLock } from './lock.ts';
import { FULL_FORMAT, MANIFEST_MAX_BYTES, type Manifest, parseManifest } from './manifest.ts';
import { type CopySource, openCopy, opens } from './media-copies.ts';
import { checkMediaKeys, type MediaKeyTarget } from './media-key-check.ts';
import { type MediaCopy, type MediaList, parseMediaList } from './media-list.ts';
import { type PgTools, requireMajor } from './pg-tools.ts';
import { type Entry, loadIdentity, openArchive, requireUnchanged, walkArchive } from './reader.ts';
import { describeError } from './schedule.ts';
import {
  checkTarget,
  forgetMediaKeys,
  type ImportTarget,
  prepareDatabase,
  QUARANTINE,
  readEpoch,
} from './target.ts';

export interface ImportDeps extends ImportTarget, MediaKeyTarget {
  readonly keyring: Keyring;
  readonly pg: PgTools;
  readonly logger: Logger;
  readonly deletionLog: DeletionLog;
  readonly skipDamagedMedia?: boolean;
}

export interface ImportResult {
  readonly epoch: number;
  readonly manifest: Manifest;
  readonly skippedMedia: number;
}

interface Scanned {
  readonly manifest: Manifest;
  readonly list: MediaList | null;
  readonly files: number;
  readonly bytes: number;
}

interface Copies {
  readonly source: CopySource;
  readonly good: readonly MediaCopy[];
  readonly damaged: number;
  readonly lock: ImportLock;
}

async function readSmall(stream: Entry): Promise<Buffer> {
  if ((stream.header.size ?? 0) > MANIFEST_MAX_BYTES) {
    throw new ArchiveError((m) => m.manifest_too_large({}));
  }
  const chunks: Buffer[] = [];
  for await (const chunk of stream) chunks.push(chunk as Buffer);
  return Buffer.concat(chunks);
}

async function scanArchive(archive: FileHandle, decrypter: Decrypter): Promise<Scanned> {
  let manifest: Manifest | undefined;
  let list: MediaList | null = null;
  let files = 0;
  let bytes = 0;
  await walkArchive(archive, decrypter, async (entry, stream) => {
    if (entry.kind === 'manifest') manifest = parseManifest(await readSmall(stream));
    if (entry.kind === 'list') {
      list = await parseMediaList(stream as AsyncIterable<Uint8Array>);
      for (const copy of list.copies.values()) bytes += copy.bytes;
      files += list.copies.size;
    }
    if (entry.kind === 'media') {
      files += 1;
      bytes += stream.header.size ?? 0;
    }
  });
  if (manifest === undefined) throw new ArchiveError((m) => m.archive_missing_manifest({}));
  return { manifest, list, files, bytes };
}

function checkManifest({ manifest, list, files, bytes }: Scanned, keyring: Keyring): void {
  const isFull = manifest.format === FULL_FORMAT;
  if (manifest.media.files !== files || manifest.media.bytes !== bytes || isFull !== !list) {
    throw new ArchiveError((m) => m.archive_media_mismatch({}));
  }
  const available = new Set(keyring.versions());
  const missing = manifest.kek_versions.filter((version) => !available.has(version));
  if (missing.length > 0) {
    throw new CommandError((m, locale) =>
      m.keyring_missing({
        count: missing.length,
        versions: new Intl.ListFormat(locale).format(missing.map(String)),
      }),
    );
  }
}

// Also one that this user may not read, so the error says which it is.
function logBadCopy({ logger }: ImportDeps, { key, name }: MediaCopy, cause: unknown): void {
  logger.warn({ key, copy: name, error: describeError(cause) }, 'a media copy cannot be read');
}

async function settleRestored({ migrationUrl, lostMediaKeys }: ImportDeps): Promise<number> {
  try {
    const epoch = await readEpoch(migrationUrl);
    await forgetMediaKeys(migrationUrl, lostMediaKeys);
    return epoch;
  } catch (error) {
    if (error instanceof CommandError) throw error;
    throw new CommandError((m) => m.restored_unread({ reason: describeError(error) }));
  }
}

async function checkCopies(
  deps: ImportDeps,
  list: MediaList | null,
  source: Omit<CopySource, 'recipient'>,
  lock: ImportLock,
): Promise<Copies> {
  const from = { ...source, recipient: list?.recipient ?? '' };
  const good: MediaCopy[] = [];
  let damaged = 0;
  for (const copy of list?.copies.values() ?? []) {
    let cause: unknown;
    if (await opens(from, copy, (error) => (cause = error))) {
      good.push(copy);
      continue;
    }
    damaged += 1;
    logBadCopy(deps, copy, cause);
  }
  if (list !== null) await lock.requireHeld();
  if (damaged > 0 && deps.skipDamagedMedia !== true) {
    const total = good.length + damaged;
    throw new CommandError((m) => m.media_copies_damaged({ count: damaged, total }));
  }
  return { source: from, good, damaged, lock };
}

// False when the copy broke after its check.
async function restoreCopy(
  deps: ImportDeps,
  files: StoredFiles,
  source: CopySource,
  copy: MediaCopy,
): Promise<boolean> {
  let unreadable = false;
  async function* read(): AsyncGenerator<Uint8Array> {
    try {
      yield* openCopy(source, copy);
    } catch (error) {
      unreadable = true;
      throw error;
    }
  }
  try {
    await files.putUnchecked(copy.key, read());
    return true;
  } catch (error) {
    if (!unreadable) throw error;
    logBadCopy(deps, copy, error);
    return false;
  }
}

async function restoreArchive(
  deps: ImportDeps,
  archive: FileHandle,
  decrypter: Decrypter,
  { good, source, lock }: Copies,
): Promise<{ epoch: number; broken: number }> {
  const files = storedFilesIn(deps.mediaDir);
  let epoch: number | undefined;
  let broken = 0;
  let current: string | undefined;
  try {
    await walkArchive(archive, decrypter, async (entry, stream) => {
      if (entry.kind === 'dump') {
        // An existing log stays as it is. A new one says that earlier deletions stand elsewhere.
        await deps.deletionLog.ensure({ afterImport: true });
        await deps.pg.restore(deps.migrationUrl, Readable.from(stream), QUARANTINE);
        epoch = await settleRestored(deps);
      } else if (entry.kind === 'media') {
        current = entry.key;
        await files.putUnchecked(entry.key, stream as AsyncIterable<Uint8Array>);
      }
    });
    for (const copy of good) {
      await lock.holdOn();
      current = copy.key;
      if (await restoreCopy(deps, files, source, copy)) continue;
      broken += 1;
      if (deps.skipDamagedMedia !== true) {
        throw new CommandError((m) => m.media_copies_damaged({ count: 1, total: good.length }));
      }
    }
  } catch (error) {
    if (epoch === undefined) throw error;
    const restored = epoch;
    deps.logger.error({ key: current, error: describeError(error) }, 'cannot restore a media file');
    const reason: CliText =
      error instanceof CommandError ? error.text : (m) => m.unexpected_error({});
    throw new CommandError((m, locale) =>
      m.media_copy_failed({ epoch: restored, reason: reason(m, locale) }),
    );
  }
  if (epoch === undefined) throw new ArchiveError((m) => m.archive_missing_dump({}));
  return { epoch, broken };
}

async function importLocked(
  deps: ImportDeps,
  lock: ImportLock,
  file: string,
  identityFile: string,
): Promise<ImportResult> {
  const decrypter = await loadIdentity(identityFile);
  await requireMajor(deps.pg, 'pg_restore');
  await requireMajor(deps.pg, 'psql');
  await checkTarget(deps);
  const { archive, stats } = await openArchive(file);
  try {
    const scanned = await scanArchive(archive, decrypter);
    checkManifest(scanned, deps.keyring);
    await checkMediaKeys(scanned.manifest, deps);
    // The archive may have been opened through a link, and the copies lie beside the file itself.
    const backupDir = dirname(await realpath(file));
    const copies = await checkCopies(deps, scanned.list, { backupDir, decrypter }, lock);
    await requireUnchanged(archive, stats);
    await prepareDatabase(deps.migrationUrl);
    const { epoch, broken } = await restoreArchive(deps, archive, decrypter, copies);
    const skippedMedia = copies.damaged + broken;
    const { manifest } = scanned;
    const { schema_version, media } = manifest;
    deps.logger.info(
      { restore_epoch: epoch, schema_version, media, skipped_copies: skippedMedia },
      'import complete',
    );
    return { epoch, manifest, skippedMedia };
  } finally {
    await archive.close().catch(() => undefined);
  }
}

// A backup run beside it could rotate this archive out and remove its copies before they are restored.
export async function importArchive(
  deps: ImportDeps,
  file: string,
  identityFile: string,
): Promise<ImportResult> {
  const lock = await takeImportLock(deps.migrationUrl);
  try {
    return await importLocked(deps, lock, file, identityFile);
  } finally {
    await lock.release();
  }
}

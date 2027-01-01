import { createHash, randomBytes } from 'node:crypto';
import { constants, createReadStream } from 'node:fs';
import { lstat, mkdtemp, open, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import type { ReadableStream as WebReadableStream } from 'node:stream/web';
import { type StoredFiles, sealMark } from '@kronaut/media';
import type { Decrypter, Encrypter } from 'age-encryption';
import type { Logger } from 'pino';
import { isErrno, isGone, linkFile, makeDir, moveFile, streamOf } from './disk-names.ts';
import { readStored } from './live-media.ts';
import { copyName, isCopyName, type MediaCopy } from './media-list.ts';
import { tryRemove } from './removal.ts';
import { describeError } from './schedule.ts';
import { sealInto } from './seal.ts';

// Never `media`: with the data directory as backup directory, the clean-up would run over the stored files.
const COPIES_DIR = 'media-copies';
const COPY_SUFFIX = '.age';
const STAGING_PREFIX = '.new-';
const SHARD_LENGTH = 2;

export type SealedFile = Pick<
  MediaCopy,
  'bytes' | 'name' | 'sealedBytes' | 'sealedSha256' | 'mediaSeal'
>;

const copiesDir = (backupDir: string): string => join(backupDir, COPIES_DIR);
const shardDir = (backupDir: string, name: string): string =>
  join(copiesDir(backupDir), name.slice(0, SHARD_LENGTH));
const copyPath = (backupDir: string, name: string): string =>
  join(shardDir(backupDir, name), `${name}${COPY_SUFFIX}`);

interface Tally {
  bytes: number;
  start: Uint8Array;
  sha256(): Buffer;
  add(chunk: Uint8Array): void;
}

function tally(): Tally {
  const hash = createHash('sha256');
  return {
    bytes: 0,
    start: new Uint8Array(),
    sha256: () => hash.digest(),
    add(chunk) {
      if (this.bytes === 0) this.start = chunk;
      this.bytes += chunk.byteLength;
      hash.update(chunk);
    },
  };
}

async function* counted(
  source: AsyncIterable<Uint8Array>,
  into: Tally,
): AsyncGenerator<Uint8Array> {
  for await (const chunk of source) {
    into.add(chunk);
    yield chunk;
  }
}

async function readAll(source: AsyncIterable<Uint8Array>): Promise<Tally> {
  const seen = tally();
  for await (const chunk of source) seen.add(chunk);
  return seen;
}

export async function hashMedia(files: StoredFiles, key: string): Promise<Buffer | null> {
  const opened = await files.open(key);
  if (opened === null) return null;
  return (await readAll(opened.stream as AsyncIterable<Uint8Array>)).sha256();
}

// The first chunk holds the whole header.
export async function sealOf(files: StoredFiles, key: string): Promise<string | undefined> {
  const seal = await readStored(files, key, async (source) => {
    for await (const start of source as AsyncIterable<Buffer>) return sealMark(start);
    return undefined;
  });
  return seal ?? undefined;
}

export async function unfinishedCopies(backupDir: string): Promise<string[]> {
  const root = copiesDir(backupDir);
  const names = await readdir(root).catch(ignoreMissing);
  return names.filter((name) => name.startsWith(STAGING_PREFIX)).map((name) => join(root, name));
}

// By the name of the copy: those that take the place of one an earlier list knows.
export type Replaced = ReadonlyMap<string, { readonly key: string; readonly damaged: boolean }>;

export interface MediaListFile {
  readonly from: string;
  readonly to: string;
}

export interface Staging {
  readonly dir: string;
  // The keys whose copy could not be put in the place of another.
  publish(list: MediaListFile, replaced: Replaced): Promise<string[]>;
  undo(archive: string, requireLock: () => Promise<void>): Promise<void>;
  discard(): Promise<void>;
}

// New copies wait here until their archive is whole, so a failed run gives all its space back.
export async function stageCopies(backupDir: string, logger: Logger): Promise<Staging> {
  const root = copiesDir(backupDir);
  await makeDir(root);
  const dir = await mkdtemp(join(root, STAGING_PREFIX));
  // By name only: there can be several hundred thousand, and their paths would take most of the memory of a run.
  const placed: string[] = [];
  let listed: string | undefined;
  const place = async (name: string, isNew: boolean): Promise<void> => {
    await makeDir(shardDir(backupDir, name));
    if (isNew) placed.push(name);
    await moveFile(join(dir, `${name}${COPY_SUFFIX}`), copyPath(backupDir, name));
  };
  // The next run reads the copy that stays and tries again, so it must not cost the backup of the database.
  const replace = async (name: string, key: string, damaged: boolean): Promise<boolean> => {
    try {
      await place(name, false);
      if (damaged) {
        logger.warn({ key }, 'a media copy was damaged or missing and has been made anew');
      }
      return true;
    } catch (error) {
      logger.error({ key, error: describeError(error) }, 'cannot put a media copy in its place');
      return false;
    }
  };
  return {
    dir,
    // The list goes first: if the run is killed after this, the next one knows the copies by it. An archive without a
    // list would stop the clean-up, while a list without an archive goes with the next rotation.
    async publish(list, replaced) {
      await linkFile(list.from, list.to).catch((error: unknown) => {
        if (!isErrno(error, 'EEXIST')) listed = list.to;
        throw error;
      });
      listed = list.to;
      const failed: string[] = [];
      for (const file of await readdir(dir)) {
        const name = file.slice(0, -COPY_SUFFIX.length);
        const old = replaced.get(name);
        if (old !== undefined) {
          if (!(await replace(name, old.key, old.damaged))) failed.push(old.key);
          continue;
        }
        await place(name, true);
      }
      return failed;
    },
    // A named archive needs all of this, also when the disk reported that naming it failed. And without the lock
    // another run may already count on these copies. It knows them by the list, which goes last.
    async undo(archive, requireLock) {
      if (!(await isGone(archive))) return;
      const take = async (path: string): Promise<void> => {
        await requireLock();
        await tryRemove(path, logger);
      };
      for (const name of placed.reverse()) await take(copyPath(backupDir, name));
      if (listed !== undefined) await take(listed);
    },
    discard: async () => void (await tryRemove(dir, logger)),
  };
}

export interface CopyTarget {
  readonly stagingDir: string;
  readonly recipient: string;
  readonly encrypter: Encrypter;
}

export async function copyMedia(
  { stagingDir, recipient, encrypter }: CopyTarget,
  files: StoredFiles,
  key: string,
): Promise<SealedFile | null> {
  return await readStored(files, key, async (source) => {
    const tmpPath = join(stagingDir, randomBytes(16).toString('hex'));
    const plain = tally();
    const sealed = tally();
    const handle = await open(tmpPath, 'wx', 0o600);
    try {
      await sealInto(handle, encrypter, counted(source, plain), (chunk) => sealed.add(chunk));
    } finally {
      await handle.close().catch(() => undefined);
    }
    const name = copyName(recipient, key, plain.sha256());
    await moveFile(tmpPath, join(stagingDir, `${name}${COPY_SUFFIX}`));
    return {
      name,
      bytes: plain.bytes,
      sealedBytes: sealed.bytes,
      sealedSha256: sealed.sha256().toString('hex'),
      mediaSeal: sealMark(Buffer.from(plain.start)),
    };
  });
}

export async function hasCopy(backupDir: string, name: string): Promise<boolean> {
  try {
    await lstat(copyPath(backupDir, name));
    return true;
  } catch (error) {
    // Taking one for new that an older backup lists would let a failed run remove it.
    if (isErrno(error, 'ENOENT') || isErrno(error, 'ENOTDIR')) return false;
    throw error;
  }
}

export async function isIntact(
  backupDir: string,
  copy: MediaCopy,
  readWhole: boolean,
): Promise<boolean> {
  const path = copyPath(backupDir, copy.name);
  try {
    const stats = await lstat(path);
    if (!stats.isFile() || stats.size !== copy.sealedBytes) return false;
    if (!readWhole) return true;
    return (await readAll(createReadStream(path))).sha256().toString('hex') === copy.sealedSha256;
  } catch {
    return false;
  }
}

export async function removeCopiesExcept(
  backupDir: string,
  needed: ReadonlySet<string>,
  requireLock: () => Promise<void>,
  logger: Logger,
): Promise<number> {
  let removed = 0;
  const root = copiesDir(backupDir);
  for (const shard of await readdir(root).catch(ignoreMissing)) {
    if (shard.length !== SHARD_LENGTH) continue;
    await requireLock();
    const files = await readdir(join(root, shard)).catch((error: unknown) => {
      logger.error({ dir: shard, error: describeError(error) }, 'cannot clean up media copies');
      return [];
    });
    for (const file of files) {
      const name = file.slice(0, -COPY_SUFFIX.length);
      if (
        !file.endsWith(COPY_SUFFIX) ||
        !isCopyName(name) ||
        !name.startsWith(shard) ||
        needed.has(name)
      )
        continue;
      if (await tryRemove(join(root, shard, file), logger)) removed += 1;
    }
  }
  return removed;
}

function ignoreMissing(error: unknown): string[] {
  if (isErrno(error, 'ENOENT')) return [];
  throw error;
}

class DamagedCopyError extends Error {
  constructor() {
    super('a media copy holds other bytes than its name says');
    this.name = 'DamagedCopyError';
  }
}

export interface CopySource {
  readonly backupDir: string;
  readonly recipient: string;
  readonly decrypter: Decrypter;
}

// Throws at the end when the content is wrong, so whoever writes it must not keep the file before that.
export async function* openCopy(
  { backupDir, recipient, decrypter }: CopySource,
  copy: MediaCopy,
): AsyncGenerator<Uint8Array> {
  const flags = constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK;
  const handle = await open(copyPath(backupDir, copy.name), flags);
  try {
    if (!(await handle.stat()).isFile()) throw new DamagedCopyError();
    const sealed = streamOf(handle) as AsyncIterable<Uint8Array>;
    const plain = (await decrypter.decrypt(
      ReadableStream.from(sealed),
    )) as WebReadableStream<Uint8Array>;
    const seen = tally();
    yield* counted(plain, seen);
    if (copyName(recipient, copy.key, seen.sha256()) !== copy.name) throw new DamagedCopyError();
  } finally {
    await handle.close().catch(() => undefined);
  }
}

export async function opens(
  source: CopySource,
  copy: MediaCopy,
  onError?: (error: unknown) => void,
): Promise<boolean> {
  try {
    await readAll(openCopy(source, copy));
    return true;
  } catch (error) {
    onError?.(error);
    return false;
  }
}

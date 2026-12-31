import { createHash, randomBytes } from 'node:crypto';
import { constants, createReadStream } from 'node:fs';
import { lstat, mkdir, open, readdir, rename, rm } from 'node:fs/promises';
import { join } from 'node:path';
import type { Readable } from 'node:stream';
import type { ReadableStream as WebReadableStream } from 'node:stream/web';
import type { MediaStore } from '@kronaut/media';
import type { Decrypter, Encrypter } from 'age-encryption';
import { isErrno } from './archive-file.ts';
import { copyName, isCopyName, type MediaCopy } from './media-list.ts';
import { sealInto } from './seal.ts';

// Never `media`: with the data directory as backup directory, the clean-up would run over the stored files.
const COPIES_DIR = 'media-copies';
const COPY_SUFFIX = '.age';
const TMP_DIR = '.tmp';
const SHARD_LENGTH = 2;

export type SealedFile = Pick<MediaCopy, 'bytes' | 'name' | 'sealedBytes' | 'sealedSha256'>;

const copiesDir = (backupDir: string): string => join(backupDir, COPIES_DIR);
const shardDir = (backupDir: string, name: string): string =>
  join(copiesDir(backupDir), name.slice(0, SHARD_LENGTH));
const copyPath = (backupDir: string, name: string): string =>
  join(shardDir(backupDir, name), `${name}${COPY_SUFFIX}`);

interface Tally {
  bytes: number;
  sha256(): Buffer;
  add(chunk: Uint8Array): void;
}

function tally(): Tally {
  const hash = createHash('sha256');
  return {
    bytes: 0,
    sha256: () => hash.digest(),
    add(chunk) {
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

export async function hashMedia(store: MediaStore, key: string): Promise<Buffer | null> {
  const opened = await store.open(key);
  if (opened === null) return null;
  return (await readAll(opened.stream as AsyncIterable<Uint8Array>)).sha256();
}

export async function clearUnfinishedCopies(backupDir: string): Promise<void> {
  await rm(join(copiesDir(backupDir), TMP_DIR), { recursive: true, force: true });
}

export interface CopyTarget {
  readonly backupDir: string;
  readonly recipient: string;
  readonly encrypter: Encrypter;
}

export async function copyMedia(
  { backupDir, recipient, encrypter }: CopyTarget,
  store: MediaStore,
  key: string,
): Promise<SealedFile | null> {
  const opened = await store.open(key);
  if (opened === null) return null;
  const source = opened.stream as Readable;
  try {
    const tmpDir = join(copiesDir(backupDir), TMP_DIR);
    await mkdir(tmpDir, { recursive: true, mode: 0o700 });
    const tmpPath = join(tmpDir, randomBytes(16).toString('hex'));
    const plain = tally();
    const sealed = tally();
    const handle = await open(tmpPath, 'wx', 0o600);
    try {
      await sealInto(handle, encrypter, counted(source, plain), (chunk) => sealed.add(chunk));
    } finally {
      await handle.close().catch(() => undefined);
    }
    const name = copyName(recipient, key, plain.sha256());
    await mkdir(shardDir(backupDir, name), { recursive: true, mode: 0o700 });
    await rename(tmpPath, copyPath(backupDir, name));
    return {
      name,
      bytes: plain.bytes,
      sealedBytes: sealed.bytes,
      sealedSha256: sealed.sha256().toString('hex'),
    };
  } finally {
    source.destroy();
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
): Promise<number> {
  let removed = 0;
  const root = copiesDir(backupDir);
  for (const shard of await readdir(root).catch(ignoreMissing)) {
    if (shard.length !== SHARD_LENGTH) continue;
    await requireLock();
    for (const file of await readdir(join(root, shard))) {
      const name = file.slice(0, -COPY_SUFFIX.length);
      if (
        !file.endsWith(COPY_SUFFIX) ||
        !isCopyName(name) ||
        !name.startsWith(shard) ||
        needed.has(name)
      )
        continue;
      await rm(join(root, shard, file), { force: true });
      removed += 1;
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
    const sealed = handle.createReadStream({ autoClose: false }) as AsyncIterable<Uint8Array>;
    const plain = (await decrypter.decrypt(
      ReadableStream.from(sealed),
    )) as WebReadableStream<Uint8Array>;
    const seen = tally();
    yield* counted(plain, seen);
    if (copyName(recipient, copy.key, seen.sha256()) !== copy.name) throw new DamagedCopyError();
  } finally {
    await handle.close();
  }
}

export async function opens(source: CopySource, copy: MediaCopy): Promise<boolean> {
  try {
    await readAll(openCopy(source, copy));
    return true;
  } catch {
    return false;
  }
}

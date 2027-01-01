import { createHash, type Hash, randomBytes } from 'node:crypto';
import { constants } from 'node:fs';
import type { FileHandle } from 'node:fs/promises';
import { link, mkdir, open as openFile, rename, rm, unlink } from 'node:fs/promises';
import { isAbsolute, join } from 'node:path';
import { Readable } from 'node:stream';
import { removeFilesBefore } from './old-files.ts';
import { isErrno, lstatOrNull } from './stat-or-null.ts';
import { isStorageKey } from './storage-key.ts';

export interface ByteRange {
  readonly start: number;
  readonly end: number;
}

type ObjectData = Uint8Array | AsyncIterable<Uint8Array>;

export type FileCheck =
  { readonly state: 'good' | 'damaged' } | { readonly state: 'away'; readonly cause: unknown };

export interface MediaStore {
  put(key: string, data: ObjectData, sha256: Uint8Array): Promise<{ bytes: number }>;
  putUnchecked(key: string, data: ObjectData): Promise<void>;
  open(
    key: string,
    range?: ByteRange,
  ): Promise<{ stream: NodeJS.ReadableStream; size: number } | null>;
  has(key: string): Promise<boolean>;
  // Reads the whole file. Damaged means other bytes; one that is missing or can't be read is away.
  check(key: string, sha256: Uint8Array, signal?: AbortSignal): Promise<FileCheck>;
  // When the file got here: a copy that keeps the old date of a file counts from the day of the copy.
  arrivedAt(key: string): Promise<Date | null>;
  // For tools that jump around in a file, such as ffmpeg. The path is only good while `use` runs.
  withFile<T>(key: string, use: (path: string) => Promise<T>): Promise<T | null>;
  delete(key: string): Promise<void>;
  removeTemporaryBefore(before: Date): Promise<number>;
}

export class MediaHashError extends Error {
  constructor() {
    super('media object has other bytes than its hash names');
    this.name = 'MediaHashError';
  }
}

const FILE_MODE = 0o640;
const DIR_MODE = 0o750;
const TMP_DIR = '.tmp';
const SHARD_LENGTH = 2;

function assertKey(key: string): void {
  if (!isStorageKey(key)) {
    throw new TypeError('invalid storage key');
  }
}

function assertRange(range: ByteRange | undefined): void {
  if (range === undefined) return;
  const { start, end } = range;
  if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start < 0 || start > end) {
    throw new TypeError('invalid byte range');
  }
}

async function writeAll(handle: FileHandle, chunk: Uint8Array): Promise<void> {
  let offset = 0;
  while (offset < chunk.byteLength) {
    const { bytesWritten } = await handle.write(chunk, offset, chunk.byteLength - offset);
    if (bytesWritten === 0) {
      throw new Error('write made no progress');
    }
    offset += bytesWritten;
  }
}

async function* singleChunk(chunk: Uint8Array): AsyncGenerator<Uint8Array> {
  yield chunk;
}

function toChunks(data: ObjectData): AsyncIterable<Uint8Array> {
  if (data instanceof Uint8Array) {
    return singleChunk(data);
  }
  if (data !== null && typeof data === 'object' && Symbol.asyncIterator in data) {
    return data;
  }
  throw new TypeError('data must be a Uint8Array or an async iterable of Uint8Array');
}

async function writeChunks(
  handle: FileHandle,
  chunks: AsyncIterable<Uint8Array>,
): Promise<{ bytes: number; hash: Hash }> {
  const hash = createHash('sha256');
  let bytes = 0;
  for await (const chunk of chunks) {
    if (!(chunk instanceof Uint8Array)) {
      throw new TypeError('chunks must be Uint8Array');
    }
    hash.update(chunk);
    await writeAll(handle, chunk);
    bytes += chunk.byteLength;
  }
  return { bytes, hash };
}

type Place = (tmpPath: string, finalPath: string, sha256: Buffer) => Promise<void>;

// False when something lies there already, which then stays as it is.
async function linkNew(tmpPath: string, finalPath: string): Promise<boolean> {
  try {
    await link(tmpPath, finalPath);
    return true;
  } catch (error) {
    if (!isErrno(error, 'EEXIST')) {
      throw error;
    }
    const existing = await lstatOrNull(finalPath);
    if (existing === null) {
      await rename(tmpPath, finalPath);
      return true;
    }
    if (!existing.isFile()) {
      throw new Error('media object is not a regular file');
    }
    return false;
  }
}

const missing = () => new Error('media object is missing');

async function checkObject(
  path: string,
  sha256: Uint8Array,
  signal?: AbortSignal,
): Promise<FileCheck> {
  const hash = createHash('sha256');
  try {
    const opened = await openObject(path, undefined);
    if (opened === null) return { state: 'away', cause: missing() };
    for await (const chunk of opened.stream) {
      signal?.throwIfAborted();
      hash.update(chunk);
    }
  } catch (cause) {
    signal?.throwIfAborted();
    return { state: 'away', cause };
  }
  return { state: hash.digest().equals(sha256) ? 'good' : 'damaged' };
}

function placeChecked(expected: Uint8Array): Place {
  return async (tmpPath, finalPath, sha256) => {
    if (!sha256.equals(expected)) throw new MediaHashError();
    if (await linkNew(tmpPath, finalPath)) return;
    const { state } = await checkObject(finalPath, expected);
    if (state !== 'good') await rename(tmpPath, finalPath);
  };
}

async function writeObject(
  tmpDir: string,
  finalPath: string,
  chunks: AsyncIterable<Uint8Array>,
  place: Place,
): Promise<{ bytes: number }> {
  const tmpPath = join(tmpDir, randomBytes(16).toString('hex'));
  const handle = await openFile(tmpPath, 'wx', FILE_MODE);
  try {
    const { bytes, hash } = await writeChunks(handle, chunks);
    await handle.sync();
    await handle.close();
    await place(tmpPath, finalPath, hash.digest());
    await rm(tmpPath, { force: true });
    return { bytes };
  } catch (error) {
    await handle.close().catch(() => undefined);
    await rm(tmpPath, { force: true }).catch(() => undefined);
    throw error;
  }
}

async function openObject(
  path: string,
  range: ByteRange | undefined,
): Promise<{ stream: NodeJS.ReadableStream; size: number } | null> {
  let handle: FileHandle;
  try {
    handle = await openFile(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  } catch (error) {
    if (isErrno(error, 'ENOENT')) {
      return null;
    }
    throw error;
  }
  try {
    const stats = await handle.stat();
    if (!stats.isFile()) {
      throw new Error('media object is not a regular file');
    }
    const bounds = range === undefined ? {} : { start: range.start, end: range.end };
    return { stream: handle.createReadStream(bounds), size: stats.size };
  } catch (error) {
    await handle.close().catch(() => undefined);
    throw error;
  }
}

export function createLocalStore(root: string): MediaStore {
  if (typeof root !== 'string' || !isAbsolute(root)) {
    throw new TypeError('root must be an absolute path');
  }
  const tmpDir = join(root, TMP_DIR);
  const shardDir = (key: string): string => join(root, key.slice(0, SHARD_LENGTH));
  const pathFor = (key: string): string => join(shardDir(key), key);

  const write = async (key: string, data: ObjectData, place: Place) => {
    assertKey(key);
    const chunks = toChunks(data);
    await mkdir(tmpDir, { recursive: true, mode: DIR_MODE });
    await mkdir(shardDir(key), { recursive: true, mode: DIR_MODE });
    return await writeObject(tmpDir, pathFor(key), chunks, place);
  };

  return {
    put: (key, data, sha256) => write(key, data, placeChecked(sha256)),

    async putUnchecked(key, data) {
      await write(key, data, async (tmpPath, finalPath) => {
        await linkNew(tmpPath, finalPath);
      });
    },

    async open(key, range) {
      assertKey(key);
      assertRange(range);
      return openObject(pathFor(key), range);
    },

    async has(key) {
      assertKey(key);
      return (await lstatOrNull(pathFor(key)))?.isFile() ?? false;
    },

    async check(key, sha256, signal) {
      assertKey(key);
      return await checkObject(pathFor(key), sha256, signal);
    },

    async arrivedAt(key) {
      assertKey(key);
      return (await lstatOrNull(pathFor(key)))?.ctime ?? null;
    },

    async withFile(key, use) {
      assertKey(key);
      const path = pathFor(key);
      if ((await lstatOrNull(path))?.isFile() !== true) return null;
      return await use(path);
    },

    async delete(key) {
      assertKey(key);
      try {
        await unlink(pathFor(key));
      } catch (error) {
        if (!isErrno(error, 'ENOENT')) {
          throw error;
        }
      }
    },

    removeTemporaryBefore: (before) => removeFilesBefore(tmpDir, before),
  };
}

const changed = () => new Error('media object changed while reading');

export interface ObjectRow {
  readonly sha256: Uint8Array;
  readonly bytes: number;
}

// Gives the bytes only when they are what the row names, so nothing is ever made from or sent with a damaged file.
export async function readObject(
  store: MediaStore,
  key: string,
  row: ObjectRow,
): Promise<Uint8Array> {
  const opened = await store.open(key);
  if (opened === null) throw missing();
  if (opened.size !== row.bytes) {
    if (opened.stream instanceof Readable) opened.stream.destroy();
    throw new Error('media object has another size than its row');
  }
  // Filled in place: gathering the pieces first would hold a large video in memory twice.
  const bytes = new Uint8Array(opened.size);
  let read = 0;
  for await (const chunk of opened.stream) {
    const piece = typeof chunk === 'string' ? Buffer.from(chunk) : chunk;
    if (read + piece.byteLength > bytes.byteLength) throw changed();
    bytes.set(piece, read);
    read += piece.byteLength;
  }
  if (read !== bytes.byteLength) throw changed();
  if (!createHash('sha256').update(bytes).digest().equals(row.sha256)) throw new MediaHashError();
  return bytes;
}

import { createHash } from 'node:crypto';
import { unlink } from 'node:fs/promises';
import { Readable } from 'node:stream';
import { MediaHashError } from './media-hash-error.ts';
import {
  type ByteRange,
  type ObjectData,
  openObject,
  type Sealing,
  sealed,
  toChunks,
} from './object-file.ts';
import { removeFilesBefore } from './old-files.ts';
import { placesIn } from './places.ts';
import { startOf } from './plain-files.ts';
import { kindOf, readHeader } from './sealed/layout.ts';
import { isErrno, lstatOrNull } from './stat-or-null.ts';
import {
  type FileCheck,
  type FileForm,
  formOf,
  lendCopy,
  lookAt,
  missing,
  placeChecked,
  type Renewal,
  type Renewing,
  renewObject,
  type StoredObject,
} from './stored-object.ts';
import { writeBeside } from './write-beside.ts';

export interface MediaStore {
  put(key: string, data: ObjectData, sha256: Uint8Array): Promise<{ bytes: number }>;
  open(
    key: string,
    range?: ByteRange,
  ): Promise<{ stream: NodeJS.ReadableStream; size: number } | null>;
  has(key: string): Promise<boolean>;
  // Reads the whole file. Damaged means other bytes; one that is missing or can't be read is away.
  check(key: string, sha256: Uint8Array, signal?: AbortSignal): Promise<FileCheck>;
  // What the first bytes alone say, so it is quick and proves nothing. Null when they can't be read or say nothing.
  formAt(key: string): Promise<FileForm | null>;
  // Whether a plain file is still given to anyone.
  allowsPlain(): Promise<boolean>;
  // Encrypts a good file that is plain or under an older key with the newest one. It only opens one that has it.
  renew(key: string, sha256: Uint8Array, renewing?: Renewing): Promise<Renewal>;
  list(): Promise<string[]>;
  // When the file got here: a copy that keeps the old date of a file counts from the day of the copy.
  arrivedAt(key: string): Promise<Date | null>;
  // For tools that jump around in a file, such as ffmpeg: a sealed one is lent out as a plain copy. The path is only good
  // while `use` runs. The signal stops the copying, and a disk without room for it is refused before.
  withFile<T>(
    key: string,
    use: (path: string) => Promise<T>,
    signal?: AbortSignal,
  ): Promise<T | null>;
  delete(key: string): Promise<void>;
  removeTemporaryBefore(before: Date): Promise<number>;
}

function assertRange(range: ByteRange | undefined): void {
  if (range === undefined) return;
  const { start, end } = range;
  if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start < 0 || start > end) {
    throw new TypeError('invalid byte range');
  }
}

export function createLocalStore(root: string, sealing: Sealing): MediaStore {
  const places = placesIn(root);
  const { tmpDir, pathFor } = places;
  const objectOf = (key: string): StoredObject => ({
    ...sealing,
    path: pathFor(key),
    name: `object:${key}`,
  });

  const put = async (key: string, data: ObjectData, expected: Uint8Array) => {
    const object = objectOf(key);
    const chunks = toChunks(data);
    await places.makeFor(key);
    const { pieces, result } = sealed(object, chunks);
    let bytes = 0;
    await writeBeside(tmpDir, pieces, async (tmpPath) => {
      const written = result();
      bytes = written.bytes;
      await placeChecked(tmpPath, object, { sha256: written.sha256, expected });
    });
    return { bytes };
  };

  return {
    put,
    list: places.list,
    allowsPlain: () => sealing.allowsPlain(),

    async open(key, range) {
      assertRange(range);
      const { path, ...object } = objectOf(key);
      return await openObject(path, object, range);
    },

    async has(key) {
      return (await lstatOrNull(pathFor(key)))?.isFile() ?? false;
    },

    async check(key, sha256, signal) {
      const found = await lookAt(objectOf(key), sha256, signal);
      return found.state === 'good'
        ? { state: 'good', form: formOf(sealing, found.version) }
        : found;
    },

    async formAt(key) {
      const start = await startOf(pathFor(key)).catch(() => null);
      const kind = start === null ? 'unknown' : kindOf(start);
      if (start === null || kind === 'unknown') return null;
      return formOf(sealing, kind === 'plain' ? null : readHeader(start).version);
    },

    async renew(key, sha256, renewing = {}) {
      await places.makeTmp();
      return await renewObject(tmpDir, { object: objectOf(key), sha256 }, renewing);
    },

    async arrivedAt(key) {
      return (await lstatOrNull(pathFor(key)))?.ctime ?? null;
    },

    async withFile(key, use, signal) {
      const { path, ...object } = objectOf(key);
      if ((await lstatOrNull(path))?.isFile() !== true) return null;
      const opened = await openObject(path, object);
      if (opened === null) return null;
      if (opened.version !== null) {
        return await lendCopy({ places, opened, signal }, use);
      }
      (opened.stream as Readable).destroy();
      return await use(path);
    },

    async delete(key) {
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

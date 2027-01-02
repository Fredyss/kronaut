import { createHash, type Hash } from 'node:crypto';
import { constants } from 'node:fs';
import { type FileHandle, open as openFile } from 'node:fs/promises';
import type { MediaKeys } from './sealed/keys.ts';
import { HEADER_BYTES, kindOf } from './sealed/layout.ts';
import { openSealed } from './sealed/open.ts';
import { SealedFileError } from './sealed/part.ts';
import { seal } from './sealed/seal.ts';
import { isErrno } from './stat-or-null.ts';
import { writeNew } from './write-beside.ts';

export interface ByteRange {
  readonly start: number;
  readonly end: number;
}

export type ObjectData = Uint8Array | AsyncIterable<Uint8Array>;

export interface Sealing {
  readonly keys: MediaKeys;
  // Until every file from before is encrypted, a plain one is read as it is (ADR-0124). Asked for a plain file only.
  allowsPlain(): Promise<boolean>;
}

async function* singleChunk(chunk: Uint8Array): AsyncGenerator<Uint8Array> {
  yield chunk;
}

export function toChunks(data: ObjectData): AsyncIterable<Uint8Array> {
  if (data instanceof Uint8Array) {
    return singleChunk(data);
  }
  if (data !== null && typeof data === 'object' && Symbol.asyncIterator in data) {
    return data;
  }
  throw new TypeError('data must be a Uint8Array or an async iterable of Uint8Array');
}

interface Measured {
  bytes: number;
  readonly hash: Hash;
}

async function* measured(
  chunks: AsyncIterable<Uint8Array>,
  sum: Measured,
): AsyncGenerator<Uint8Array> {
  for await (const chunk of chunks) {
    if (!(chunk instanceof Uint8Array)) {
      throw new TypeError('chunks must be Uint8Array');
    }
    sum.hash.update(chunk);
    sum.bytes += chunk.byteLength;
    yield chunk;
  }
}

export interface NamedFile {
  // Says what the file is, so one that lies in the place of another doesn't open.
  readonly name: string;
  readonly keys: MediaKeys;
}

export interface Sealed {
  readonly pieces: AsyncIterable<Uint8Array>;
  // Of the plain bytes, once all pieces were read.
  result(): { readonly bytes: number; readonly sha256: Buffer };
}

export function sealed(file: NamedFile, chunks: AsyncIterable<Uint8Array>): Sealed {
  const sum: Measured = { bytes: 0, hash: createHash('sha256') };
  return {
    pieces: seal(file.keys, file.name, measured(chunks, sum)),
    result: () => ({ bytes: sum.bytes, sha256: sum.hash.digest() }),
  };
}

// For a file whose place is known, like the one export of a run.
export async function writeSealed(
  path: string,
  { mode, ...file }: NamedFile & { readonly mode: number },
  chunks: AsyncIterable<Uint8Array>,
): Promise<{ readonly bytes: number }> {
  const { pieces, result } = sealed(file, chunks);
  await writeNew(path, pieces, mode);
  return { bytes: result().bytes };
}

export interface OpenedObject {
  readonly stream: NodeJS.ReadableStream;
  readonly size: number;
}

export interface OpenedMedia extends OpenedObject {
  // Of the media key, or null for a plain file.
  readonly version: number | null;
}

// The disk gave the file, but plain ones are refused by now.
export class PlainFileError extends SealedFileError {
  constructor() {
    super('the media file is not encrypted');
    this.name = 'PlainFileError';
  }
}

async function streamOf(
  handle: FileHandle,
  { name, keys, allowsPlain }: Sealing & { readonly name: string },
  range: ByteRange | undefined,
): Promise<OpenedMedia> {
  const stats = await handle.stat();
  if (!stats.isFile()) {
    throw new Error('media object is not a regular file');
  }
  const { bytesRead, buffer } = await handle.read(Buffer.alloc(HEADER_BYTES), 0, HEADER_BYTES, 0);
  const kind = kindOf(buffer.subarray(0, bytesRead));
  if (kind === 'unknown') {
    throw new SealedFileError('the start of the media file is damaged, or of a later version');
  }
  if (kind === 'plain') {
    if (!(await allowsPlain())) throw new PlainFileError();
    const bounds = range === undefined ? { start: 0 } : { start: range.start, end: range.end };
    return { stream: handle.createReadStream(bounds), size: stats.size, version: null };
  }
  const { stream, size, version } = await openSealed(handle, { keys, name });
  return { stream: stream(range), size, version };
}

export async function openObject(
  path: string,
  file: Sealing & { readonly name: string },
  range?: ByteRange,
): Promise<OpenedMedia | null> {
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
    return await streamOf(handle, file, range);
  } catch (error) {
    await handle.close().catch(() => undefined);
    throw error;
  }
}

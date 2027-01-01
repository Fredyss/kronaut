import type { FileHandle } from 'node:fs/promises';
import { Readable } from 'node:stream';
import type { ByteRange } from '../object-file.ts';
import { type Extent, extentOf, type PartRange, partsOf } from './extent.ts';
import type { MediaKeys } from './keys.ts';
import { HEADER_BYTES, type Header, kindOf, readHeader, SEALED_PART_BYTES } from './layout.ts';
import { fileKeyOf, openPart, SealedFileError } from './part.ts';

// How many parts are read from the disk at once.
const READ_PARTS = 4;

export interface SealedFile {
  readonly version: number;
  readonly size: number;
  stream(range?: ByteRange): Readable;
}

interface Opened {
  readonly handle: FileHandle;
  readonly header: Header;
  readonly key: Buffer;
  readonly extent: Extent;
}

async function readAt(handle: FileHandle, position: number, length: number): Promise<Buffer> {
  const bytes = Buffer.allocUnsafe(length);
  let read = 0;
  while (read < length) {
    const { bytesRead } = await handle.read(bytes, read, length - read, position + read);
    if (bytesRead === 0) break;
    read += bytesRead;
  }
  return bytes.subarray(0, read);
}

// Gives each part once it is opened, so a damaged one doesn't keep back the good ones before it.
async function* openParts(file: Opened, first: number, count: number): AsyncGenerator<Buffer> {
  const { handle, header, key, extent } = file;
  const from = HEADER_BYTES + first * SEALED_PART_BYTES;
  const sealed = await readAt(handle, from, count * SEALED_PART_BYTES);
  for (let index = 0; index < count; index++) {
    const at = index * SEALED_PART_BYTES;
    const place = { number: first + index, last: first + index === extent.parts - 1 };
    yield openPart(key, header, place, sealed.subarray(at, at + SEALED_PART_BYTES));
  }
}

async function* plainBytes(file: Opened, range: PartRange | null): AsyncGenerator<Buffer> {
  if (range === null) return;
  let { skip, bytes: left } = range;
  for (let first = range.first; first <= range.last; first += READ_PARTS) {
    const count = Math.min(READ_PARTS, range.last - first + 1);
    for await (const plain of openParts(file, first, count)) {
      const wanted = plain.subarray(skip, skip + left);
      skip = 0;
      left -= wanted.byteLength;
      yield wanted;
    }
  }
}

function streamOf(file: Opened, range: ByteRange | undefined): Readable {
  const parts = partsOf(file.extent, range);
  const stream = Readable.from(plainBytes(file, parts), { objectMode: false });
  // Not in the generator, which never ends when nobody reads the first byte.
  stream.once('close', () => {
    file.handle.close().catch(() => {});
  });
  return stream;
}

// Reads the last part first, so a file that was cut short or swapped for another one doesn't open at all. The handle
// stays the caller's until it takes the stream, which closes it.
export async function openSealed(
  handle: FileHandle,
  { keys, name }: { readonly keys: MediaKeys; readonly name: string },
): Promise<SealedFile> {
  const { size } = await handle.stat();
  const extent = extentOf(size);
  const start = await readAt(handle, 0, HEADER_BYTES);
  if (extent === null || kindOf(start) !== 'sealed')
    throw new SealedFileError('the media file is cut short');
  const header = readHeader(start);
  const mediaKey = await keys.of(header.version);
  // Every key that a file still needs was there at the start, so this one was given up or the header is wrong.
  if (mediaKey === undefined) {
    throw new SealedFileError(`media key ${header.version} is not there`);
  }
  const file = { handle, header, key: fileKeyOf(mediaKey, header, name), extent };
  await openParts(file, extent.parts - 1, 1).next();
  return {
    version: header.version,
    size: extent.plainBytes,
    stream: (range) => streamOf(file, range),
  };
}

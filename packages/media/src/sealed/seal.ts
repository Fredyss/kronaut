import { randomBytes } from 'node:crypto';
import type { MediaKeys } from './keys.ts';
import { headerOf, PART_BYTES, SALT_BYTES } from './layout.ts';
import { fileKeyOf, sealPart } from './part.ts';

// Cuts a stream into pieces of one size. Only the last one is shorter, and it is empty only when there is nothing.
async function* pieces(chunks: AsyncIterable<Uint8Array>): AsyncGenerator<Buffer> {
  let piece = Buffer.allocUnsafe(PART_BYTES);
  let filled = 0;
  let any = false;
  for await (const chunk of chunks) {
    let at = 0;
    while (at < chunk.byteLength) {
      if (filled === PART_BYTES) {
        yield piece;
        any = true;
        piece = Buffer.allocUnsafe(PART_BYTES);
        filled = 0;
      }
      const some = chunk.subarray(at, at + PART_BYTES - filled);
      piece.set(some, filled);
      filled += some.byteLength;
      at += some.byteLength;
    }
  }
  if (filled > 0 || !any) yield piece.subarray(0, filled);
}

export async function* seal(
  keys: MediaKeys,
  name: string,
  chunks: AsyncIterable<Uint8Array>,
): AsyncGenerator<Buffer> {
  const { version, key: mediaKey } = keys.newest;
  const header = headerOf(version, randomBytes(SALT_BYTES));
  const key = fileKeyOf(mediaKey, header, name);
  yield header.bytes;
  let number = 0;
  let held: Buffer | undefined;
  for await (const piece of pieces(chunks)) {
    if (held !== undefined) {
      yield sealPart(key, header, { number, last: false }, held);
      number += 1;
    }
    held = piece;
  }
  if (held !== undefined) yield sealPart(key, header, { number, last: true }, held);
}

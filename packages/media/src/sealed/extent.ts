import type { ByteRange } from '../object-file.ts';
import { HEADER_BYTES, PART_BYTES, SEALED_PART_BYTES, TAG_BYTES } from './layout.ts';

export interface Extent {
  readonly parts: number;
  readonly plainBytes: number;
}

// The size isn't in the header, because an export is written before its size is known. Null for a length that no
// sealed file has.
export function extentOf(fileBytes: number): Extent | null {
  const body = fileBytes - HEADER_BYTES;
  const parts = Math.ceil(body / SEALED_PART_BYTES);
  const last = body - (parts - 1) * SEALED_PART_BYTES;
  if (body < TAG_BYTES || last < TAG_BYTES || (parts > 1 && last === TAG_BYTES)) return null;
  return { parts, plainBytes: body - parts * TAG_BYTES };
}

export interface PartRange {
  readonly first: number;
  readonly last: number;
  // What of the opened parts lies outside of the range.
  readonly skip: number;
  readonly bytes: number;
}

// Null when nothing of the file lies in the range.
export function partsOf({ plainBytes }: Extent, range: ByteRange | undefined): PartRange | null {
  const start = range?.start ?? 0;
  const end = Math.min(range?.end ?? Number.POSITIVE_INFINITY, plainBytes - 1);
  if (start > end) return null;
  const first = Math.floor(start / PART_BYTES);
  return {
    first,
    last: Math.floor(end / PART_BYTES),
    skip: start - first * PART_BYTES,
    bytes: end - start + 1,
  };
}

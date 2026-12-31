import { statfs } from 'node:fs/promises';
import { CommandError } from '../errors.ts';
import { gigabytes } from '../format.ts';
import { listMedia, mediaState } from './live-media.ts';
import type { MediaCopy } from './media-list.ts';

// The database often shares this disk and stops when it is full.
const SPARE_BYTES = 1024 ** 3;

export type FreeBytes = (dir: string) => Promise<number>;

export async function freeBytes(dir: string): Promise<number> {
  const { bavail, bsize } = await statfs(dir);
  return bavail * bsize;
}

async function bytesToCopy(
  mediaDir: string,
  last: ReadonlyMap<string, MediaCopy>,
): Promise<number> {
  let bytes = 0;
  for (const key of await listMedia(mediaDir)) {
    const live = await mediaState(mediaDir, key);
    if (live !== null && last.get(key)?.bytes !== live.bytes) bytes += live.bytes;
  }
  return bytes;
}

export async function requireRoom(
  mediaDir: string,
  last: ReadonlyMap<string, MediaCopy>,
  free: () => Promise<number>,
): Promise<void> {
  const copying = await bytesToCopy(mediaDir, last);
  if (copying === 0) return;
  const needed = copying + SPARE_BYTES;
  const available = await free();
  if (available >= needed) return;
  throw new CommandError((m, locale) =>
    m.backup_no_room({ needed: gigabytes(locale, needed), free: gigabytes(locale, available) }),
  );
}

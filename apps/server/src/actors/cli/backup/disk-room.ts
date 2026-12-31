import { statfs } from 'node:fs/promises';
import { CommandError } from '../errors.ts';
import { gigabytes } from '../format.ts';
import { listMedia, mediaState } from './live-media.ts';
import { isIntact } from './media-copies.ts';
import type { MediaCopy } from './media-list.ts';

// The database often shares this disk and stops when it is full.
const SPARE_BYTES = 1024 ** 3;

export type FreeBytes = (dir: string) => Promise<number>;

export async function freeBytes(dir: string): Promise<number> {
  const { bavail, bsize } = await statfs(dir);
  return bavail * bsize;
}

export interface RoomNeeds {
  readonly backupDir: string;
  readonly mediaDir: string;
  readonly last: ReadonlyMap<string, MediaCopy>;
  readonly archiveBytes: number;
}

async function bytesToCopy({ backupDir, mediaDir, last }: RoomNeeds): Promise<number> {
  let bytes = 0;
  for (const key of await listMedia(mediaDir)) {
    const live = await mediaState(mediaDir, key);
    if (live === null) continue;
    const copy = last.get(key);
    const stays = copy?.bytes === live.bytes && (await isIntact(backupDir, copy, false));
    if (!stays) bytes += live.bytes;
  }
  return bytes;
}

export async function requireRoom(needs: RoomNeeds, free: () => Promise<number>): Promise<void> {
  const copying = await bytesToCopy(needs);
  // Without new files only the archive has to fit, so a server low on space still gets its backup.
  const needed = needs.archiveBytes + (copying === 0 ? 0 : copying + SPARE_BYTES);
  const available = await free();
  if (available >= needed) return;
  throw new CommandError((m, locale) =>
    m.backup_no_room({
      needed: gigabytes(locale, needed, 'ceil'),
      free: gigabytes(locale, available, 'floor'),
    }),
  );
}

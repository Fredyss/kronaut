import { statfs } from 'node:fs/promises';
import { CommandError } from '../errors.ts';
import { gigabytes } from '../format.ts';
import { listMedia, mediaState } from './live-media.ts';
import { isIntact } from './media-copies.ts';
import type { MediaCopy } from './media-list.ts';

// The database often shares this disk and stops when it is full.
const SPARE_BYTES = 1024 ** 3;
// A line has about 290: three hashes, the names of its fields, sizes and a date.
const LIST_LINE_BYTES = 400;

export type FreeBytes = (dir: string) => Promise<number>;

export async function freeBytes(dir: string): Promise<number> {
  const { bavail, bsize } = await statfs(dir);
  return bavail * bsize;
}

export interface RoomNeeds {
  readonly backupDir: string;
  readonly mediaDir: string;
  readonly last: ReadonlyMap<string, MediaCopy>;
  readonly dumpBytes: number;
}

// Asked before each copy. The check at the start counted most of them, but not one whose damage shows only when it is
// read, and that one must not cost the backup of the database.
export type HasRoom = (key: string, bytes: number) => Promise<boolean>;

interface Planned {
  readonly files: number;
  readonly copies: Map<string, number>;
}

async function planCopies({ backupDir, mediaDir, last }: RoomNeeds): Promise<Planned> {
  const keys = await listMedia(mediaDir);
  const copies = new Map<string, number>();
  for (const key of keys) {
    const live = await mediaState(mediaDir, key);
    if (live === null) continue;
    const copy = last.get(key);
    const stays = copy?.bytes === live.bytes && (await isIntact(backupDir, copy, false));
    if (!stays) copies.set(key, live.bytes);
  }
  return { files: keys.length, copies };
}

export async function requireRoom(needs: RoomNeeds, free: () => Promise<number>): Promise<HasRoom> {
  const { files, copies } = await planCopies(needs);
  // The list is written twice, beside the archive and inside it.
  const archive = needs.dumpBytes + 2 * files * LIST_LINE_BYTES;
  let open = 0;
  for (const bytes of copies.values()) open += bytes;
  // Without new files only the archive has to fit, so a server low on space still gets its backup.
  const needed = archive + (copies.size === 0 ? 0 : open + SPARE_BYTES);
  const available = await free();
  if (available < needed) {
    throw new CommandError((m, locale) =>
      m.backup_no_room({
        needed: gigabytes(locale, needed, 'ceil'),
        free: gigabytes(locale, available, 'floor'),
      }),
    );
  }
  return async (key, bytes) => {
    const planned = copies.get(key);
    if (planned === undefined) return (await free()) >= archive + open + bytes + SPARE_BYTES;
    copies.delete(key);
    open -= planned;
    return true;
  };
}

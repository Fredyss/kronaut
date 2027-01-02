import type { StoredFiles } from '@kronaut/media';
import type { Logger } from 'pino';
import { CommandError } from '../errors.ts';
import { gigabytes } from '../format.ts';
import { listMedia } from './live-media.ts';
import { isIntact } from './media-copies.ts';
import type { MediaCopy } from './media-list.ts';

// The database often shares this disk and stops when it is full.
const MAX_SPARE_BYTES = 1024 ** 3;
// A line has up to 450: three hashes, the header of an encrypted file, the names of its fields, sizes and a date.
const LIST_LINE_BYTES = 500;

export interface RoomNeeds {
  readonly backupDir: string;
  readonly files: StoredFiles;
  readonly last: ReadonlyMap<string, MediaCopy>;
  readonly dumpBytes: number;
  readonly logger: Logger;
}

// Asked before each copy. The check at the start counted the files without a copy. One whose copy turns out damaged when
// it is read, or whose bytes changed, must not cost the backup of the database. A copy can wait when the older one is as good.
export type HasRoom = (key: string, bytes: number, canWait: boolean) => Promise<boolean>;

interface Planned {
  readonly files: number;
  readonly allBytes: number;
  readonly copies: Map<string, number>;
}

async function planCopies({ backupDir, files, last, logger }: RoomNeeds): Promise<Planned> {
  const keys = await listMedia(files, logger);
  const copies = new Map<string, number>();
  let allBytes = 0;
  for (const key of keys) {
    // One that can't be looked at is left to the copying, which knows whether it is a damaged one.
    const live = await files.stat(key).catch(() => null);
    if (live === null) continue;
    allBytes += live.bytes;
    const copy = last.get(key);
    if (copy === undefined || !(await isIntact(backupDir, copy, false)))
      copies.set(key, live.bytes);
  }
  return { files: keys.length, allBytes, copies };
}

// As much again as all copies of the run take, so one small photo never costs a server low on space its backup.
function spareFor(copied: number): number {
  return Math.min(copied, MAX_SPARE_BYTES);
}

export async function requireRoom(needs: RoomNeeds, free: () => Promise<number>): Promise<HasRoom> {
  const { files, allBytes, copies } = await planCopies(needs);
  // The list is written twice, beside the archive and inside it.
  const archive = needs.dumpBytes + 2 * files * LIST_LINE_BYTES;
  let open = 0;
  for (const bytes of copies.values()) open += bytes;
  let copied = open;
  const needed = archive + open + spareFor(copied);
  const available = await free();
  if (available < needed) {
    throw new CommandError((m, locale) =>
      m.backup_no_room({
        needed: gigabytes(locale, needed, 'ceil'),
        free: gigabytes(locale, available, 'floor'),
      }),
    );
  }
  return async (key, bytes, canWait) => {
    const planned = copies.get(key);
    if (planned === undefined) {
      // One that can wait leaves as much free as all files take, so weeks of new uploads still fit beside it.
      const spare = canWait ? allBytes : spareFor(copied + bytes);
      if ((await free()) < archive + open + bytes + spare) return false;
      copied += bytes;
      return true;
    }
    copies.delete(key);
    open -= planned;
    return true;
  };
}

import { markVersion } from '@kronaut/media';
import type { Logger } from 'pino';
import { copyName, type MediaCopy } from './media-list.ts';

// What the database says about a stored file. The hash is that of what the file holds, encrypted or not.
export interface MediaRow {
  readonly sha256: Uint8Array | null;
  readonly isDamaged: boolean;
}

export interface KnownMedia {
  readonly recipient: string;
  // The versions of the media key that the database still names.
  readonly versions: ReadonlySet<number>;
  // Of the files that have one.
  rowsOf(keys: readonly string[]): Promise<ReadonlyMap<string, MediaRow>>;
}

const NO_ROW: MediaRow = { sha256: null, isDamaged: false };

const PART = 1000;

// All rows together would take more memory than the list of copies leaves.
export async function* withRows(
  keys: readonly string[],
  { rowsOf }: Pick<KnownMedia, 'rowsOf'>,
): AsyncGenerator<{ readonly key: string; readonly row: MediaRow }> {
  for (let start = 0; start < keys.length; start += PART) {
    const part = keys.slice(start, start + PART);
    const rows = await rowsOf(part);
    for (const key of part) yield { key, row: rows.get(key) ?? NO_ROW };
  }
}

// Why a stored file has other bytes than its last copy, although it holds the same picture or video.
type Rewritten = 'encrypted' | 'moved';

// Null when nothing speaks for the older copy, so only a new one will do. The name of a plain copy proves what it holds.
// That of an encrypted one can't: it counts unless it is doubtful, and only while its key is known and older than the
// file's. A file that gets a new header under the same key was uploaded again, because its stored one was damaged.
export function rewrittenSince(
  last: MediaCopy,
  { mediaSeal, sha256 }: Pick<MediaCopy, 'mediaSeal'> & Pick<MediaRow, 'sha256'>,
  { recipient, versions }: Omit<KnownMedia, 'rowsOf'>,
): Rewritten | null {
  if (mediaSeal === undefined) return null;
  if (last.mediaSeal === undefined) {
    const isGood = sha256 !== null && copyName(recipient, last.key, sha256) === last.name;
    return isGood ? 'encrypted' : null;
  }
  const older = markVersion(last.mediaSeal);
  const opens = versions.has(older) && older < markVersion(mediaSeal);
  return opens && !last.doubtful ? 'moved' : null;
}

// How many files were encrypted anew since the last backup, and how many of them keep their older copy.
export type Tally = Record<'copied' | Rewritten, number>;

export function logTally(logger: Logger, { copied, encrypted, moved }: Tally): void {
  if (copied > 0) {
    logger.info(
      { files: copied },
      'media files were encrypted since the last backup and are copied once more; older backups keep the copies from before',
    );
  }
  if (encrypted > 0) {
    logger.warn(
      { files: encrypted },
      'not enough free disk space to copy media files that were encrypted since the last backup; this one lists their older copies, which hold the same',
    );
  }
  if (moved > 0) {
    logger.warn(
      { files: moved },
      'not enough free disk space to copy media files that got a newer media key since the last backup; this one lists their older copies, which need the older key',
    );
  }
}

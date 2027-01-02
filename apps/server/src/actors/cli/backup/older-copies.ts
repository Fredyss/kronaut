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
  // Whether the database names this version of the media key.
  knowsKey(version: number): Promise<boolean>;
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
// file's. A file that gets a new header under the same key was uploaded again or put back, so its stored one may have been
// damaged.
export async function rewrittenSince(
  last: MediaCopy,
  { mediaSeal, sha256 }: Pick<MediaCopy, 'mediaSeal'> & Pick<MediaRow, 'sha256'>,
  { recipient, knowsKey }: Pick<KnownMedia, 'recipient' | 'knowsKey'>,
): Promise<Rewritten | null> {
  if (mediaSeal === undefined || !(await knowsKey(markVersion(mediaSeal)))) return null;
  if (last.mediaSeal === undefined) {
    const isGood = sha256 !== null && copyName(recipient, last.key, sha256) === last.name;
    return isGood ? 'encrypted' : null;
  }
  const older = markVersion(last.mediaSeal);
  if (last.doubtful || older >= markVersion(mediaSeal)) return null;
  return (await knowsKey(older)) ? 'moved' : null;
}

// What the other bytes of a file say about it. Good: it was encrypted, or is the plain file that its row names. Unclear:
// it has a new header and no newer key. Then it was uploaded again or put back and encrypted, or its header is damaged,
// and only the media key tells which.
export type OtherBytes = 'good' | 'unclear' | 'damaged';

export async function otherBytesOf(
  last: MediaCopy,
  { name, mediaSeal }: Pick<MediaCopy, 'name' | 'mediaSeal'>,
  { sha256, isDamaged }: MediaRow,
  { recipient, knowsKey }: Pick<KnownMedia, 'recipient' | 'knowsKey'>,
): Promise<OtherBytes> {
  if (isDamaged) return 'damaged';
  if (mediaSeal === undefined) {
    return sha256 !== null && copyName(recipient, last.key, sha256) === name ? 'good' : 'damaged';
  }
  const version = markVersion(mediaSeal);
  if (mediaSeal === last.mediaSeal || !(await knowsKey(version))) return 'damaged';
  const isNewer = last.mediaSeal === undefined || markVersion(last.mediaSeal) < version;
  return isNewer ? 'good' : 'unclear';
}

// How many files were encrypted anew since the last backup, and how many of them keep their older copy.
export type Tally = Record<'copied' | 'unclear' | Rewritten, number>;

export function logTally(logger: Logger, { copied, unclear, encrypted, moved }: Tally): void {
  if (copied > 0) {
    logger.info(
      { files: copied },
      'media files were encrypted or put back since the last backup and are copied once more; older backups keep the copies from before',
    );
  }
  if (unclear > 0) {
    logger.warn(
      { files: unclear },
      'media files were put back or uploaded again since the last backup, or are damaged, and are copied once more; the weekly look at all files marks the damaged ones, and older backups keep the copies from before',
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

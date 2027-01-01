import { isStorageKey } from '@kronaut/media';
import { type CliText, CommandError } from '../errors.ts';

export const MANIFEST_NAME = 'manifest.json';
export const DUMP_NAME = 'db.dump';
export const LIST_NAME = 'media.jsonl';
export const MEDIA_PREFIX = 'media/';
export type ArchiveEntry =
  { kind: 'manifest' } | { kind: 'dump' } | { kind: 'list' } | { kind: 'media'; key: string };

export interface EntryHeader {
  readonly name: string;
  readonly type?: string | null | undefined;
}

export class ArchiveError extends CommandError {
  constructor(text: CliText) {
    super(text);
    this.name = 'ArchiveError';
  }
}

export function classifyEntry(header: EntryHeader): ArchiveEntry {
  if (header.type !== 'file') throw new ArchiveError((m) => m.archive_non_regular({}));
  if (header.name === MANIFEST_NAME) return { kind: 'manifest' };
  if (header.name === DUMP_NAME) return { kind: 'dump' };
  if (header.name === LIST_NAME) return { kind: 'list' };
  if (header.name.startsWith(MEDIA_PREFIX)) {
    const key = header.name.slice(MEDIA_PREFIX.length);
    if (isStorageKey(key)) return { kind: 'media', key };
  }
  throw new ArchiveError((m) => m.archive_outside_whitelist({}));
}

export interface EntryOrder {
  next(entry: ArchiveEntry): void;
  finish(): void;
}

// The files themselves or one list of their copies, never both.
function mediaOnce(): (entry: ArchiveEntry) => void {
  let listed = false;
  const keys = new Set<string>();
  return (entry) => {
    if (entry.kind !== 'media' && entry.kind !== 'list') {
      throw new ArchiveError((m) => m.archive_repeats_dump({}));
    }
    const repeats = entry.kind === 'list' ? keys.size > 0 : keys.has(entry.key);
    if (listed || repeats) throw new ArchiveError((m) => m.archive_repeats_media({}));
    if (entry.kind === 'list') listed = true;
    else keys.add(entry.key);
  };
}

export function entryOrder(): EntryOrder {
  let stage: 'dump' | 'body' | 'done' = 'dump';
  const checkMedia = mediaOnce();
  return {
    next(entry) {
      if (stage === 'done') throw new ArchiveError((m) => m.archive_manifest_last({}));
      if (stage === 'dump') {
        if (entry.kind !== 'dump') throw new ArchiveError((m) => m.archive_dump_first({}));
        stage = 'body';
        return;
      }
      if (entry.kind === 'manifest') stage = 'done';
      else checkMedia(entry);
    },
    finish() {
      if (stage !== 'done') throw new ArchiveError((m) => m.archive_incomplete({}));
    },
  };
}

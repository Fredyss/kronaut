import { access, readFile } from 'node:fs/promises';
import { parseLine } from './lines.ts';
import {
  type ChannelEntry,
  type DeletionEntry,
  isErrno,
  type LogHead,
  type ReviewerEntry,
  type WorkspaceEntry,
} from './log.ts';

interface Written {
  readonly id: string;
  readonly at: string;
}

type Confirmed = Written & { readonly confirmed: boolean };

export type LoggedDeletion = WorkspaceEntry & Confirmed;
export type LoggedErasure = ReviewerEntry & Confirmed;
export type LoggedWipe = ChannelEntry & Confirmed;

export interface UnreadableLine {
  readonly path: string;
  readonly line: number;
}

export interface ReadLogs {
  readonly heads: readonly LogHead[];
  readonly entries: readonly (LoggedDeletion | LoggedErasure | LoggedWipe)[];
  readonly unreadable: readonly UnreadableLine[];
}

interface Collected {
  readonly heads: LogHead[];
  readonly entries: Map<string, (DeletionEntry | ChannelEntry) & Written>;
  readonly confirmed: Set<string>;
  readonly aborted: Set<string>;
  readonly unreadable: UnreadableLine[];
}

function collect(into: Collected, path: string, text: string): void {
  for (const [index, raw] of text.split('\n').entries()) {
    if (raw.trim() === '') continue;
    const line = parseLine(raw);
    if (line === null) into.unreadable.push({ path, line: index + 1 });
    else if ('log' in line)
      into.heads.push({ id: line.log, afterImport: line.afterImport === true });
    else if ('entry' in line) {
      const { entry: id, ...rest } = line;
      if (!into.entries.has(id)) into.entries.set(id, { id, ...rest });
    } else if ('confirms' in line) into.confirmed.add(line.confirms);
    else into.aborted.add(line.aborts);
  }
}

// The live file and its copy hold the same entries, and only one of them may hold the confirmation.
export async function readLog(paths: readonly string[]): Promise<ReadLogs> {
  const all: Collected = {
    heads: [],
    entries: new Map(),
    confirmed: new Set(),
    aborted: new Set(),
    unreadable: [],
  };
  for (const path of paths) collect(all, path, await readFile(path, 'utf8'));
  const entries = [...all.entries.values()]
    .filter(({ id }) => all.confirmed.has(id) || !all.aborted.has(id))
    .map((entry) => ({
      ...entry,
      confirmed: entry.kind === 'channel.data_deleted' || all.confirmed.has(entry.id),
    }))
    .sort((a, b) => a.at.localeCompare(b.at));
  return { heads: all.heads, entries, unreadable: all.unreadable };
}

export async function logExists(path: string): Promise<boolean> {
  try {
    await access(path);
    return true;
  } catch (error) {
    if (isErrno(error, 'ENOENT')) return false;
    throw error;
  }
}

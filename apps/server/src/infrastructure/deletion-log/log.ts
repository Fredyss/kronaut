import { randomUUID } from 'node:crypto';
import { type FileHandle, link, mkdir, open, rm } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import type { Logger } from 'pino';
import { Temporal } from 'temporal-polyfill';
import { DELETIONS_FILE, type DeletionKind, type Line, parseLine } from './lines.ts';

const FILE_MODE = 0o640;
const DIR_MODE = 0o750;
const NEWLINE = 0x0a;
const HEAD_MAX_BYTES = 4096;
// Class 08 is a lost connection, class 57 a server that stops, and 40003 says it itself: the commit may have gone through.
const UNSURE = /^(?:08|57|40003)/;
const SQLSTATE = /^[0-9A-Z]{5}$/;

export interface WorkspaceEntry {
  readonly kind: DeletionKind;
  readonly workspaceId: string;
}

export interface ReviewerEntry {
  readonly kind: 'reviewer.erased';
  readonly workspaceId: string;
  readonly reviewLinkIds: readonly string[];
}

// Written after the deletion, so the line stands for itself and no second one confirms it.
export interface ChannelEntry {
  readonly kind: 'channel.data_deleted';
  readonly workspaceId: string;
  readonly requestId: string;
  readonly deletedAt: string;
  readonly channelIds: readonly string[];
}

export type DeletionEntry = WorkspaceEntry | ReviewerEntry;

export interface LogHead {
  readonly id: string;
  readonly afterImport: boolean;
}

type WrittenEntry = (DeletionEntry | ChannelEntry) & {
  readonly entry: string;
  readonly at: string;
};

export type RecordEntry = (entry: DeletionEntry) => Promise<void>;

export interface DeletionLog {
  readonly path: string;
  ensure(options?: { readonly afterImport: boolean }): Promise<LogHead | null>;
  note(entry: ChannelEntry): Promise<void>;
  logged<T>(action: (record: RecordEntry) => Promise<T>): Promise<T>;
}

export function isErrno(error: unknown, code: string): boolean {
  return error instanceof Error && (error as NodeJS.ErrnoException).code === code;
}

function textOf(line: Line | WrittenEntry): string {
  return `${JSON.stringify(line)}\n`;
}

async function syncDirectory(path: string): Promise<void> {
  const handle = await open(path, 'r');
  try {
    await handle.sync();
  } finally {
    await handle.close();
  }
}

// The file appears with its first line or not at all, also when two processes make it at once.
async function create(path: string, afterImport: boolean): Promise<void> {
  await mkdir(dirname(path), { recursive: true, mode: DIR_MODE });
  const temp = `${path}.${randomUUID()}.tmp`;
  const head: Line = {
    log: randomUUID(),
    at: Temporal.Now.instant().toString({ smallestUnit: 'millisecond' }),
    ...(afterImport ? { afterImport } : {}),
  };
  try {
    const handle = await open(temp, 'wx', FILE_MODE);
    try {
      await handle.writeFile(textOf(head));
      await handle.sync();
    } finally {
      await handle.close();
    }
    await link(temp, path).catch((error: unknown) => {
      if (!isErrno(error, 'EEXIST')) throw error;
    });
  } finally {
    await rm(temp, { force: true });
  }
  await syncDirectory(dirname(path));
}

async function openOrCreate(path: string, afterImport: boolean): Promise<FileHandle> {
  try {
    return await open(path, 'r');
  } catch (error) {
    if (!isErrno(error, 'ENOENT')) throw error;
  }
  await create(path, afterImport);
  return await open(path, 'r');
}

async function readHead(handle: FileHandle): Promise<LogHead | null> {
  const { buffer, bytesRead } = await handle.read(
    Buffer.alloc(HEAD_MAX_BYTES),
    0,
    HEAD_MAX_BYTES,
    0,
  );
  const [first = ''] = buffer.toString('utf8', 0, bytesRead).split('\n');
  const line = parseLine(first);
  return line !== null && 'log' in line
    ? { id: line.log, afterImport: line.afterImport === true }
    : null;
}

async function endsWithNewline(handle: FileHandle): Promise<boolean> {
  const { size } = await handle.stat();
  if (size === 0) return true;
  const { buffer } = await handle.read(Buffer.alloc(1), 0, 1, size - 1);
  return buffer[0] === NEWLINE;
}

// One write on an O_APPEND file, so lines of two processes never mix. A last line that a crash cut off is ended first.
export async function appendText(path: string, text: string): Promise<void> {
  const handle = await open(path, 'a+', FILE_MODE);
  try {
    const bytes = Buffer.from((await endsWithNewline(handle)) ? text : `\n${text}`);
    const { bytesWritten } = await handle.write(bytes);
    if (bytesWritten !== bytes.length) throw new Error('the deletion log took only part of a line');
    await handle.sync();
  } finally {
    await handle.close();
  }
}

function rolledBack(error: unknown): boolean {
  const code = error instanceof Error ? (error as Error & { code?: unknown }).code : undefined;
  return typeof code === 'string' && SQLSTATE.test(code) && !UNSURE.test(code);
}

export function deletionLogIn(dataDir: string, logger: Logger): DeletionLog {
  const path = join(dataDir, DELETIONS_FILE);
  const at = () => Temporal.Now.instant().toString({ smallestUnit: 'millisecond' });

  const ensure: DeletionLog['ensure'] = async (options = { afterImport: false }) => {
    const handle = await openOrCreate(path, options.afterImport);
    try {
      return await readHead(handle);
    } finally {
      await handle.close();
    }
  };

  // What the action did stands either way, so a missing second line only leaves the entry unconfirmed.
  const settle = async (line: Line): Promise<void> => {
    try {
      await appendText(path, textOf(line));
    } catch (err) {
      logger.error({ err }, 'the deletion log could not be completed; check its last entry');
    }
  };

  const append = async (id: string, entry: DeletionEntry | ChannelEntry): Promise<void> => {
    await ensure();
    await appendText(path, textOf({ entry: id, at: at(), ...entry }));
  };

  return {
    path,
    ensure,
    note: (entry) => append(randomUUID(), entry),
    async logged(action) {
      const entry = randomUUID();
      let written: 'no' | 'failed' | 'yes' = 'no';
      const record: RecordEntry = async (deletion) => {
        written = 'failed';
        await append(entry, deletion);
        written = 'yes';
      };
      const state = () => written;
      try {
        const result = await action(record);
        if (state() === 'yes') await settle({ confirms: entry, at: at() });
        return result;
      } catch (error) {
        if (state() === 'failed' || (state() === 'yes' && rolledBack(error))) {
          await settle({ aborts: entry, at: at() });
        }
        throw error;
      }
    },
  };
}

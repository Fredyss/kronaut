import { lstat, readdir } from 'node:fs/promises';
import { basename, join } from 'node:path';
import type { Readable } from 'node:stream';
import { isStorageKey, type MediaStore } from '@kronaut/media';
import type { Logger } from 'pino';
import { isErrno } from './disk-names.ts';
import { describeError } from './schedule.ts';

const SHARD = /^[0-9a-f]{2}$/;

export interface FileState {
  readonly bytes: number;
  readonly mtimeMs: number;
}

// It costs the whole backup, so the log says which file to repair.
export function logUnreadable(logger: Logger, key: string): (error: unknown) => never {
  return (error) => {
    logger.error({ key, error: describeError(error) }, 'cannot back up a stored media file');
    throw error;
  };
}

// Null for a file that is gone. On some network disks closing a file that was only read can fail. Without a listener
// that would end the process when `use` fails before it reads, while an error of the reading itself reaches it.
export async function readStored<T>(
  store: MediaStore,
  key: string,
  use: (source: Readable, size: number) => Promise<T>,
): Promise<T | null> {
  const opened = await store.open(key);
  if (opened === null) return null;
  const source = opened.stream as Readable;
  source.on('error', () => undefined);
  try {
    return await use(source, opened.size);
  } finally {
    source.destroy();
  }
}

async function readdirOrEmpty(path: string, logger: Logger) {
  try {
    return await readdir(path, { withFileTypes: true });
  } catch (error) {
    if (isErrno(error, 'ENOENT')) return [];
    logger.error(
      { dir: basename(path), error: describeError(error) },
      'cannot list the stored media files',
    );
    throw error;
  }
}

export async function listMedia(mediaDir: string, logger: Logger): Promise<string[]> {
  const keys: string[] = [];
  for (const shard of await readdirOrEmpty(mediaDir, logger)) {
    if (!shard.isDirectory() || !SHARD.test(shard.name)) continue;
    for (const entry of await readdirOrEmpty(join(mediaDir, shard.name), logger))
      if (isStorageKey(entry.name) && entry.name.startsWith(shard.name)) keys.push(entry.name);
  }
  return keys.sort();
}

export async function mediaState(mediaDir: string, key: string): Promise<FileState | null> {
  try {
    const stats = await lstat(join(mediaDir, key.slice(0, 2), key));
    return { bytes: stats.size, mtimeMs: stats.mtimeMs };
  } catch (error) {
    if (isErrno(error, 'ENOENT')) return null;
    throw error;
  }
}

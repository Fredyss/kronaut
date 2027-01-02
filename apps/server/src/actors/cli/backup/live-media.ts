import { basename } from 'node:path';
import type { Readable } from 'node:stream';
import { finished } from 'node:stream/promises';
import type { StoredFiles } from '@kronaut/media';
import type { Logger } from 'pino';
import { describeError } from './schedule.ts';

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
  files: StoredFiles,
  key: string,
  use: (source: Readable, size: number) => Promise<T>,
): Promise<T | null> {
  const opened = await files.open(key);
  if (opened === null) return null;
  const source = opened.stream as Readable;
  source.on('error', () => undefined);
  try {
    return await use(source, opened.size);
  } finally {
    source.destroy();
  }
}

export async function canBeRead(files: StoredFiles, key: string): Promise<boolean> {
  return await readStored(files, key, (source) => finished(source.resume())).then(
    () => true,
    () => false,
  );
}

export async function listMedia(files: StoredFiles, logger: Logger): Promise<string[]> {
  try {
    return await files.list();
  } catch (error) {
    const { path } = error as NodeJS.ErrnoException;
    logger.error(
      { dir: path === undefined ? undefined : basename(path), error: describeError(error) },
      'cannot list the stored media files',
    );
    throw error;
  }
}

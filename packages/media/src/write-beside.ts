import { randomBytes } from 'node:crypto';
import { type FileHandle, link, open, rename, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { isErrno, lstatOrNull } from './stat-or-null.ts';

const FILE_MODE = 0o640;

export const TEMPORARY_NAME = /^[0-9a-f]{32}$/;
// Of a plain copy for a video tool, so the end of the change-over doesn't wait for it.
export const LENT_PREFIX = 'lent-';

async function writeAll(handle: FileHandle, chunk: Uint8Array): Promise<void> {
  let offset = 0;
  while (offset < chunk.byteLength) {
    const { bytesWritten } = await handle.write(chunk, offset, chunk.byteLength - offset);
    if (bytesWritten === 0) {
      throw new Error('write made no progress');
    }
    offset += bytesWritten;
  }
}

// Leaves nothing behind when it fails, apart from a file that was there before.
export async function writeNew(
  path: string,
  chunks: AsyncIterable<Uint8Array>,
  mode: number = FILE_MODE,
): Promise<void> {
  const handle = await open(path, 'wx', mode);
  try {
    for await (const chunk of chunks) {
      await writeAll(handle, chunk);
    }
    await handle.sync();
    await handle.close();
  } catch (error) {
    await handle.close().catch(() => undefined);
    await rm(path, { force: true }).catch(() => undefined);
    throw error;
  }
}

// Writes a temporary file on the same disk and lets `place` put it into its place, so nobody ever sees half a file.
export async function writeBeside<T>(
  tmpDir: string,
  chunks: AsyncIterable<Uint8Array>,
  place: (tmpPath: string) => Promise<T>,
  { prefix = '', mode }: { readonly prefix?: string; readonly mode?: number } = {},
): Promise<T> {
  const tmpPath = join(tmpDir, `${prefix}${randomBytes(16).toString('hex')}`);
  await writeNew(tmpPath, chunks, mode);
  try {
    return await place(tmpPath);
  } finally {
    await rm(tmpPath, { force: true }).catch(() => undefined);
  }
}

// False when something lies there already, which then stays as it is.
export async function linkNew(tmpPath: string, finalPath: string): Promise<boolean> {
  try {
    await link(tmpPath, finalPath);
    return true;
  } catch (error) {
    if (!isErrno(error, 'EEXIST')) {
      throw error;
    }
    const existing = await lstatOrNull(finalPath);
    if (existing === null) {
      await rename(tmpPath, finalPath);
      return true;
    }
    if (!existing.isFile()) {
      throw new Error('media object is not a regular file');
    }
    return false;
  }
}

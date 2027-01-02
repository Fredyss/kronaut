import { constants } from 'node:fs';
import { type FileHandle, open } from 'node:fs/promises';
import { join } from 'node:path';
import { entriesOf } from './places.ts';
import { HEADER_BYTES, kindOf } from './sealed/layout.ts';
import { isErrno } from './stat-or-null.ts';

const FLAGS = constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK;

// The bytes that say what a file is. Null for one that is gone or empty.
export async function startOf(path: string): Promise<Buffer | null> {
  let handle: FileHandle;
  try {
    handle = await open(path, FLAGS);
  } catch (error) {
    if (isErrno(error, 'ENOENT')) return null;
    throw error;
  }
  try {
    const { bytesRead, buffer } = await handle.read(Buffer.alloc(HEADER_BYTES), 0, HEADER_BYTES, 0);
    return bytesRead === 0 ? null : buffer.subarray(0, bytesRead);
  } finally {
    await handle.close();
  }
}

// Whether a file with such a name is still plain. Others lie there too: the copies that the video tools work on, because
// those can't open a sealed file, and what an operator or the system left behind.
export async function holdsPlainFile(dir: string, named: RegExp): Promise<boolean> {
  for (const entry of await entriesOf(dir)) {
    if (!entry.isFile() || !named.test(entry.name)) continue;
    const start = await startOf(join(dir, entry.name));
    if (start !== null && kindOf(start) === 'plain') return true;
  }
  return false;
}

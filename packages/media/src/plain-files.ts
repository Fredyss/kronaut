import { type FileHandle, open } from 'node:fs/promises';
import { join } from 'node:path';
import { entriesOf } from './places.ts';
import { HEADER_BYTES, type Kind, kindOf } from './sealed/layout.ts';
import { isErrno } from './stat-or-null.ts';

// Null for a file that is gone or empty.
async function kindAt(path: string): Promise<Kind | null> {
  let handle: FileHandle;
  try {
    handle = await open(path, 'r');
  } catch (error) {
    if (isErrno(error, 'ENOENT')) return null;
    throw error;
  }
  try {
    const { bytesRead, buffer } = await handle.read(Buffer.alloc(HEADER_BYTES), 0, HEADER_BYTES, 0);
    return bytesRead === 0 ? null : kindOf(buffer.subarray(0, bytesRead));
  } finally {
    await handle.close();
  }
}

// Whether a file with such a name is still plain. Others lie there too: the copies that the video tools work on, because
// those can't open a sealed file, and what an operator or the system left behind.
export async function holdsPlainFile(dir: string, named: RegExp): Promise<boolean> {
  for (const entry of await entriesOf(dir)) {
    if (!entry.isFile() || !named.test(entry.name)) continue;
    if ((await kindAt(join(dir, entry.name))) === 'plain') return true;
  }
  return false;
}

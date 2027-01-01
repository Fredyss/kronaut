import type { ReadStream } from 'node:fs';
import { type FileHandle, link, lstat, mkdir, rename, stat } from 'node:fs/promises';

export function isErrno(error: unknown, code: string): boolean {
  return error instanceof Error && (error as NodeJS.ErrnoException).code === code;
}

// A network disk can report a failure for a call that worked, when it loses the answer and asks again.

async function isSameFile(one: string, other: string): Promise<boolean> {
  const [a, b] = await Promise.all([one, other].map((path) => lstat(path).catch(() => null)));
  return a != null && b != null && a.ino === b.ino && a.dev === b.dev;
}

// Only when the disk says so: any other error leaves it open whether something is there.
export async function isGone(path: string): Promise<boolean> {
  try {
    await lstat(path);
    return false;
  } catch (error) {
    return isErrno(error, 'ENOENT');
  }
}

export async function linkFile(from: string, to: string): Promise<void> {
  try {
    await link(from, to);
  } catch (error) {
    if (!(await isSameFile(from, to))) throw error;
  }
}

export async function moveFile(from: string, to: string): Promise<void> {
  try {
    await rename(from, to);
  } catch (error) {
    const isThere = await lstat(to).then(
      () => true,
      () => false,
    );
    if (!isThere || !(await isGone(from))) throw error;
  }
}

// Not `recursive`: with it Node reports ENOENT, whatever the reason is. A link to a folder will do too.
export async function makeDir(path: string): Promise<void> {
  try {
    await mkdir(path, { mode: 0o700 });
  } catch (error) {
    const found = await stat(path).catch((why: unknown) => {
      throw isErrno(error, 'EEXIST') && !isErrno(why, 'ENOENT') ? why : error;
    });
    if (!found.isDirectory()) throw error;
  }
}

// The caller closes the file. When that fails, as it can on some network disks, the stream hears of it too, and would
// end the process without a listener. An error of the reading itself still reaches the reader.
export function streamOf(handle: FileHandle): ReadStream {
  const stream = handle.createReadStream({ start: 0, autoClose: false });
  stream.on('error', () => undefined);
  return stream;
}

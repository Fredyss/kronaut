import { link, lstat, rename } from 'node:fs/promises';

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

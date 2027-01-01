import { statfs } from 'node:fs/promises';

// What work that nobody waits for leaves free, because the database often shares the disk.
export const SPARE_BYTES = 1024 ** 3;

const DISK_FULL: ReadonlySet<unknown> = new Set(['ENOSPC', 'EDQUOT']);

export function isDiskFull(error: unknown): boolean {
  return error instanceof Error && 'code' in error && DISK_FULL.has(error.code);
}

export async function freeBytes(dir: string): Promise<number> {
  const { bavail, bsize, frsize } = await statfs(dir);
  // Blocks are counted in `frsize`, which FUSE and virtiofs mounts can report much smaller than `bsize`.
  return bavail * (frsize || bsize);
}

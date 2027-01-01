import { statfs } from 'node:fs/promises';

export async function freeBytes(dir: string): Promise<number> {
  const { bavail, bsize, frsize } = await statfs(dir);
  // Blocks are counted in `frsize`, which FUSE and virtiofs mounts can report much smaller than `bsize`.
  return bavail * (frsize || bsize);
}

import { readdir, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { isErrno, lstatOrNull } from './stat-or-null.ts';

export async function removeFilesBefore(dir: string, before: Date): Promise<number> {
  let entries: string[];
  try {
    entries = await readdir(dir);
  } catch (error) {
    if (isErrno(error, 'ENOENT')) return 0;
    throw error;
  }
  let removed = 0;
  for (const entry of entries) {
    const path = join(dir, entry);
    const stats = await lstatOrNull(path);
    if (stats === null || !stats.isFile() || stats.mtimeMs >= before.getTime()) continue;
    await rm(path, { force: true });
    removed++;
  }
  return removed;
}

import { lstat, rm, unlink } from 'node:fs/promises';
import { basename } from 'node:path';
import type { Logger } from 'pino';
import { isErrno } from './disk-names.ts';
import { describeError } from './schedule.ts';

// For a file that may not be deleted, `rm` reports ENOTDIR, because it then tries to delete it as a folder.
export async function remove(path: string): Promise<void> {
  try {
    if (!(await lstat(path)).isDirectory()) return await unlink(path);
  } catch (error) {
    if (isErrno(error, 'ENOENT')) return;
    throw error;
  }
  try {
    await rm(path, { recursive: true, force: true });
  } catch (error) {
    if (!isErrno(error, 'ENOTDIR')) throw error;
    throw Object.assign(new Error('a file in the folder may not be deleted'), { code: 'EPERM' });
  }
}

// One that can't be deleted must not keep the others.
export async function tryRemove(path: string, logger: Logger): Promise<boolean> {
  try {
    await remove(path);
    return true;
  } catch (err) {
    logger.error(
      { name: basename(path), error: describeError(err) },
      'cannot remove a backup file',
    );
    return false;
  }
}

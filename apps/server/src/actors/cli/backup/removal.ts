import { rm } from 'node:fs/promises';
import { basename } from 'node:path';
import type { Logger } from 'pino';
import { describeError } from './schedule.ts';

// One that can't be deleted must not keep the others.
export async function tryRemove(path: string, logger: Logger): Promise<boolean> {
  try {
    await rm(path, { recursive: true, force: true });
    return true;
  } catch (err) {
    logger.error(
      { name: basename(path), error: describeError(err) },
      'cannot remove an old backup file',
    );
    return false;
  }
}

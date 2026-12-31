import { type SessionLock, takeSessionLock } from '@kronaut/db';
import { CommandError } from '../errors.ts';

// Held by whoever removes or needs media copies: a backup run and an import.
export async function takeBackupLock(connectionString: string): Promise<SessionLock> {
  const lock = await takeSessionLock(connectionString, 'kronaut_backup');
  if (lock === null) throw new CommandError((m) => m.backup_running({}));
  return lock;
}

export interface LastingLock {
  keep(): Promise<void>;
  release(): Promise<void>;
}

// An import takes the lock again after a lost connection: stopping would not bring back what a run removed meanwhile.
export async function takeLastingLock(connectionString: string): Promise<LastingLock> {
  let lock = await takeBackupLock(connectionString);
  return {
    async keep() {
      if (await lock.held()) return;
      await lock.release();
      lock = await takeBackupLock(connectionString);
    },
    release: () => lock.release(),
  };
}

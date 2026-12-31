import { type SessionLock, takeSessionLock } from '@kronaut/db';
import { CommandError } from '../errors.ts';

const LOCK_NAME = 'kronaut_backup';
const RETRY_MS = 60_000;

// Held by whoever removes or needs media copies: a backup run and an import.
export async function takeBackupLock(connectionString: string): Promise<SessionLock> {
  const lock = await takeSessionLock(connectionString, LOCK_NAME);
  if (lock === null) throw new CommandError((m) => m.backup_running({}));
  return lock;
}

export async function requireHeld(lock: SessionLock): Promise<void> {
  if (!(await lock.held())) throw new CommandError((m) => m.backup_lock_lost({}));
}

export interface ImportLock {
  requireHeld(): Promise<void>;
  holdOn(): Promise<void>;
  release(): Promise<void>;
}

export async function takeImportLock(connectionString: string): Promise<ImportLock> {
  let lock = await takeBackupLock(connectionString);
  let retryAt = 0;
  return {
    requireHeld: () => requireHeld(lock),
    // Once the database is restored, stopping would only leave a half-full target, so a lost lock is taken again when
    // it is free, and the import goes on either way.
    async holdOn() {
      if (performance.now() < retryAt || (await lock.held())) return;
      retryAt = performance.now() + RETRY_MS;
      await lock.release();
      lock = (await takeSessionLock(connectionString, LOCK_NAME).catch(() => null)) ?? lock;
    },
    release: () => lock.release(),
  };
}

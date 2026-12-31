import { type SessionLock, takeSessionLock } from '@kronaut/db';

// Held by whoever removes or needs media copies: a backup run and an import.
export function takeBackupLock(connectionString: string): Promise<SessionLock | null> {
  return takeSessionLock(connectionString, 'kronaut_backup');
}

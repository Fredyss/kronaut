import type { Actor } from '@kronaut/db';
import { lockKept } from '../../base/workspaces/open.ts';
import { lockStorageKeys } from './key-lock.ts';
import { type ExpectedFile, stillExpected } from './listing.ts';
import { checkFile, type FileState, type StoredFilesDeps } from './stored-files.ts';

const SYSTEM: Actor = { kind: 'system' };

export type RenewedState = Exclude<FileState, 'good'> | 'encrypted' | 'current' | 'left';

// Encrypts a file that is plain or under an older key with the newest one, and marks one that isn't what its row names.
// The new file is written without a lock. It takes the place of the old one only while the row still wants it, so a
// video that was cleared or deleted meanwhile doesn't come back. Its locks go as wherever a file is put in place.
export async function renewFile(
  deps: StoredFilesDeps,
  file: ExpectedFile,
  signal: AbortSignal,
): Promise<RenewedState> {
  const { db, store } = deps;
  const { workspaceId, key, sha256, marked } = file;
  let vanished = false;
  const place = (replace: () => Promise<boolean>) =>
    db.withTenant(workspaceId, SYSTEM, async (trx) => {
      if (!(await lockKept(trx, workspaceId))) return false;
      await lockStorageKeys(trx, [key]);
      if (!(await stillExpected(trx, file))) return false;
      const replaced = await replace();
      vanished = !replaced;
      return replaced;
    });
  const again = () => renewFile(deps, file, signal);
  const found = await store.renew(key, sha256, { signal, place });
  if (found.state === 'left') return vanished ? await again() : 'left';
  const good = found.state === 'good';
  const state = good === marked ? await checkFile(deps, file, signal) : found.state;
  if (state !== 'good') return state;
  // It came back between the two looks, maybe plain.
  if (!good) return await again();
  return found.renewed ? 'encrypted' : 'current';
}

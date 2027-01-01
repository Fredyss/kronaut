import { mkdir, readdir, rename } from 'node:fs/promises';
import { join } from 'node:path';
import { openObject, type Sealing } from '../object-file.ts';
import { startOf } from '../plain-files.ts';
import { lstatOrNull } from '../stat-or-null.ts';
import { isStorageKey } from '../storage-key.ts';
import { writeBeside } from '../write-beside.ts';
import { kindOf } from './layout.ts';

export interface OpenedFolder {
  readonly files: number;
  // Those that were there already, from an earlier run.
  readonly kept: number;
  // By storage key, with what went wrong.
  readonly failed: ReadonlyMap<string, Error>;
}

export interface FolderToOpen extends Pick<Sealing, 'keys'> {
  readonly from: string;
  readonly to: string;
}

// This never writes an encrypted file, so one with that name is another, such as the one to open in the same folder.
async function requirePlain(path: string): Promise<void> {
  const start = await startOf(path);
  if (start === null || kindOf(start) === 'plain') return;
  throw new Error('the new folder has another file with this name, and it is not a plain one');
}

// For manual recovery without a database: every media file below a folder, by the name it has there, as a plain file.
// One that is plain already is copied. A file gets its name once it is whole, so a run that was stopped can be repeated.
export async function openFolder({ from, to, keys }: FolderToOpen): Promise<OpenedFolder> {
  const entries = await readdir(from, { recursive: true, withFileTypes: true });
  await mkdir(to, { recursive: true, mode: 0o700 });
  const failed = new Map<string, Error>();
  let files = 0;
  let kept = 0;
  for (const { name, parentPath } of entries.filter((entry) => entry.isFile())) {
    if (!isStorageKey(name)) continue;
    const path = join(to, name);
    try {
      if ((await lstatOrNull(path)) !== null) {
        await requirePlain(path);
        kept += 1;
        continue;
      }
      const file = { keys, allowsPlain: async () => true, name: `object:${name}` };
      const opened = await openObject(join(parentPath, name), file);
      if (opened === null) continue;
      const bytes = opened.stream as AsyncIterable<Uint8Array>;
      await writeBeside(to, bytes, (tmpPath) => rename(tmpPath, path), { mode: 0o600 });
      files += 1;
    } catch (error) {
      failed.set(name, error instanceof Error ? error : new Error(String(error)));
    }
  }
  return { files, kept, failed };
}

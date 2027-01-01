import { mkdir, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { openObject, type Sealing } from '../object-file.ts';
import { isStorageKey } from '../storage-key.ts';
import { writeNew } from '../write-beside.ts';

export interface OpenedFolder {
  readonly files: number;
  // By storage key, with what went wrong.
  readonly failed: ReadonlyMap<string, Error>;
}

export interface FolderToOpen extends Pick<Sealing, 'keys'> {
  readonly from: string;
  readonly to: string;
}

// For manual recovery without a database: every media file below a folder, by the name it has there, as a plain file.
// One that is plain already is copied.
export async function openFolder({ from, to, keys }: FolderToOpen): Promise<OpenedFolder> {
  const entries = await readdir(from, { recursive: true, withFileTypes: true });
  await mkdir(to, { recursive: true, mode: 0o700 });
  const failed = new Map<string, Error>();
  let files = 0;
  for (const { name, parentPath } of entries.filter((entry) => entry.isFile())) {
    if (!isStorageKey(name)) continue;
    try {
      const file = { keys, allowsPlain: async () => true, name: `object:${name}` };
      const opened = await openObject(join(parentPath, name), file);
      if (opened === null) continue;
      await writeNew(join(to, name), opened.stream as AsyncIterable<Uint8Array>, 0o600);
      files += 1;
    } catch (error) {
      failed.set(name, error instanceof Error ? error : new Error(String(error)));
    }
  }
  return { files, failed };
}

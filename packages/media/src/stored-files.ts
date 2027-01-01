import { constants } from 'node:fs';
import { type FileHandle, open } from 'node:fs/promises';
import { type ObjectData, type OpenedObject, toChunks } from './object-file.ts';
import { placesIn } from './places.ts';
import { isErrno, lstatOrNull } from './stat-or-null.ts';
import { linkNew, writeBeside } from './write-beside.ts';

export interface FileStat {
  readonly bytes: number;
  readonly mtimeMs: number;
}

// The files as they lie, sealed or plain, without any key. For the backup and the import only (ADR-0124).
export interface StoredFiles {
  list(): Promise<string[]>;
  stat(key: string): Promise<FileStat | null>;
  open(key: string): Promise<OpenedObject | null>;
  // Never takes the place of a file that is there.
  putUnchecked(key: string, data: ObjectData): Promise<void>;
}

async function openAsItLies(path: string): Promise<OpenedObject | null> {
  let handle: FileHandle;
  try {
    handle = await open(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  } catch (error) {
    if (isErrno(error, 'ENOENT')) return null;
    throw error;
  }
  try {
    const stats = await handle.stat();
    if (!stats.isFile()) throw new Error('media object is not a regular file');
    return { stream: handle.createReadStream({ start: 0 }), size: stats.size };
  } catch (error) {
    await handle.close().catch(() => undefined);
    throw error;
  }
}

export function storedFilesIn(root: string): StoredFiles {
  const places = placesIn(root);
  return {
    list: places.list,
    async stat(key) {
      const stats = await lstatOrNull(places.pathFor(key));
      return stats === null ? null : { bytes: stats.size, mtimeMs: stats.mtimeMs };
    },
    open: async (key) => await openAsItLies(places.pathFor(key)),
    async putUnchecked(key, data) {
      const path = places.pathFor(key);
      await places.makeFor(key);
      await writeBeside(places.tmpDir, toChunks(data), async (tmpPath) => {
        await linkNew(tmpPath, path);
      });
    },
  };
}

import { mkdir, readdir } from 'node:fs/promises';
import { isAbsolute, join } from 'node:path';
import { isErrno } from './stat-or-null.ts';
import { isStorageKey } from './storage-key.ts';

const DIR_MODE = 0o750;
const TMP_DIR = '.tmp';
const SHARD_LENGTH = 2;
const SHARD = /^[0-9a-f]{2}$/;

export interface Places {
  readonly tmpDir: string;
  pathFor(key: string): string;
  makeTmp(): Promise<void>;
  makeFor(key: string): Promise<void>;
  // The keys of all files, in order. Anything else that lies in the folder is left out.
  list(): Promise<string[]>;
}

export async function entriesOf(path: string) {
  try {
    return await readdir(path, { withFileTypes: true });
  } catch (error) {
    if (isErrno(error, 'ENOENT')) return [];
    throw error;
  }
}

// Where the files lie in the media folder.
export function placesIn(root: string): Places {
  if (typeof root !== 'string' || !isAbsolute(root)) {
    throw new TypeError('root must be an absolute path');
  }
  const tmpDir = join(root, TMP_DIR);
  const shardDir = (key: string): string => {
    if (!isStorageKey(key)) {
      throw new TypeError('invalid storage key');
    }
    return join(root, key.slice(0, SHARD_LENGTH));
  };
  const makeTmp = async (): Promise<void> => {
    await mkdir(tmpDir, { recursive: true, mode: DIR_MODE });
  };
  return {
    tmpDir,
    makeTmp,
    pathFor: (key) => join(shardDir(key), key),
    async makeFor(key) {
      await makeTmp();
      await mkdir(shardDir(key), { recursive: true, mode: DIR_MODE });
    },
    async list() {
      const keys: string[] = [];
      for (const shard of await entriesOf(root)) {
        if (!shard.isDirectory() || !SHARD.test(shard.name)) continue;
        for (const { name } of await entriesOf(join(root, shard.name))) {
          if (isStorageKey(name) && name.startsWith(shard.name)) keys.push(name);
        }
      }
      return keys.sort();
    },
  };
}

import { lstat, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { isStorageKey } from '@kronaut/media';
import { isErrno } from './archive-file.ts';

const SHARD = /^[0-9a-f]{2}$/;

export interface FileState {
  readonly bytes: number;
  readonly mtimeMs: number;
}

async function readdirOrEmpty(path: string) {
  try {
    return await readdir(path, { withFileTypes: true });
  } catch (error) {
    if (isErrno(error, 'ENOENT')) return [];
    throw error;
  }
}

export async function listMedia(mediaDir: string): Promise<string[]> {
  const keys: string[] = [];
  for (const shard of await readdirOrEmpty(mediaDir)) {
    if (!shard.isDirectory() || !SHARD.test(shard.name)) continue;
    for (const entry of await readdirOrEmpty(join(mediaDir, shard.name))) {
      if (isStorageKey(entry.name) && entry.name.startsWith(shard.name)) keys.push(entry.name);
    }
  }
  return keys.sort();
}

export async function mediaState(mediaDir: string, key: string): Promise<FileState | null> {
  try {
    const stats = await lstat(join(mediaDir, key.slice(0, 2), key));
    return { bytes: stats.size, mtimeMs: stats.mtimeMs };
  } catch (error) {
    if (isErrno(error, 'ENOENT')) return null;
    throw error;
  }
}

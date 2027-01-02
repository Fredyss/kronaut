import { createHash, randomBytes } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { MediaStore } from './local-store.ts';

export { toChunks } from './object-file.ts';

import { mediaKeys } from './sealed/keys.ts';
import { headerOf, SALT_BYTES } from './sealed/layout.ts';
import type { Staging, UploadPart } from './staging.ts';

// One key for all tests, so a store can read what another one wrote.
const TEST_KEY = Buffer.alloc(32, 'media');

export const TEST_SEALING = {
  keys: mediaKeys(new Map([[1, TEST_KEY]])),
  allowsPlain: async () => true,
};

// What `sealMark` gives for a file that was just encrypted under this version of the key.
export const newMark = (version: number): string =>
  headerOf(version, randomBytes(SALT_BYTES)).bytes.toString('hex');

// Puts any bytes under a key, so a test can have a file that isn't what its row names.
export async function putBytes(store: MediaStore, key: string, bytes: Uint8Array): Promise<void> {
  await store.put(key, bytes, createHash('sha256').update(bytes).digest());
}

// The folder that a server started by a test gets, with the key of TEST_SEALING.
export async function testKeysIn(parent: string): Promise<string> {
  const dir = join(parent, 'media-keys');
  await mkdir(dir, { recursive: true });
  await writeFile(join(dir, '1'), `${TEST_KEY.toString('base64')}\n`);
  return dir;
}

export async function stagePart(
  staging: Staging,
  target: UploadPart,
  bytes: Uint8Array,
): Promise<void> {
  await staging.place(await staging.receive(target, bytes), target);
}

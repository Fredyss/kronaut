import { randomBytes } from 'node:crypto';
import { chmod, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { mediaKeysIn } from './key-folder.ts';

let dir: string;
beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'kronaut-keys-'));
});
afterEach(() => rm(dir, { recursive: true, force: true }));

async function addKey(name: string): Promise<Buffer> {
  const key = randomBytes(32);
  await writeFile(join(dir, name), `${key.toString('base64').replace('=', '')}\n`);
  return key;
}

describe('the folder of the media keys', () => {
  it('gives every version, and the one with the highest number for new files', async () => {
    const [second, tenth] = [await addKey('2'), await addKey('10')];
    await writeFile(join(dir, 'README'), 'no key');
    const keys = await mediaKeysIn(dir);
    expect(keys.newest).toEqual({ version: 10, key: tenth });
    expect(await keys.of(2)).toEqual(second);
    expect(await keys.of(1)).toBeUndefined();
  });

  it('finds a version that was added since, and new files stay with the one from the start', async () => {
    const first = await addKey('1');
    const keys = await mediaKeysIn(dir);
    const second = await addKey('2');
    expect(await keys.of(2)).toEqual(second);
    expect(keys.newest).toEqual({ version: 1, key: first });
  });

  it('never takes another key for a version it knows', async () => {
    const first = await addKey('1');
    const keys = await mediaKeysIn(dir);
    await addKey('1');
    await addKey('2');
    await keys.of(2);
    expect(await keys.of(1)).toEqual(first);
  });

  it('is refused when it is empty, missing or holds something else', async () => {
    await expect(mediaKeysIn(dir)).rejects.toThrow(
      `there is no media key in ${dir}. Bring back every file from your copy of the secrets`,
    );
    await expect(mediaKeysIn(join(dir, 'nowhere'))).rejects.toThrow(/nowhere can't be read$/);
    for (const content of ['', 'too short']) {
      await writeFile(join(dir, '1'), content);
      await expect(mediaKeysIn(dir)).rejects.toThrow(
        `${join(dir, '1')} doesn't hold a media key. Bring back the file from your copy of the secrets, or delete it`,
      );
    }
  });

  it.skipIf(process.getuid?.() === 0)('names a key that can’t be read', async () => {
    await addKey('1');
    await chmod(join(dir, '1'), 0o000);
    await expect(mediaKeysIn(dir)).rejects.toThrow(`${join(dir, '1')} can't be read`);
  });
});

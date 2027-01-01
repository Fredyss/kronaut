import { mkdtemp, readdir, readFile, rm, stat, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createLocalStore } from './local-store.ts';
import { storedFilesIn } from './stored-files.ts';
import { putBytes, TEST_SEALING } from './testing.ts';

const [ONE, TWO] = ['0a'.repeat(32), 'ff'.repeat(32)];

let root: string;
beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'kronaut-stored-'));
});
afterEach(() => rm(root, { recursive: true, force: true }));

const pathOf = (key: string) => join(root, key.slice(0, 2), key);

async function read(key: string): Promise<Buffer> {
  const opened = await storedFilesIn(root).open(key);
  const chunks: Buffer[] = [];
  for await (const chunk of opened?.stream ?? []) chunks.push(Buffer.from(chunk));
  const bytes = Buffer.concat(chunks);
  expect(opened?.size).toBe(bytes.byteLength);
  return bytes;
}

describe('the files as they lie', () => {
  it('gives a sealed file without opening it, and it opens again at another place', async () => {
    const plain = Buffer.from('a photo');
    await putBytes(createLocalStore(root, TEST_SEALING), ONE, plain);
    const lying = await read(ONE);
    expect(lying).toEqual(await readFile(pathOf(ONE)));
    expect(lying.includes(plain)).toBe(false);
    const other = join(root, 'other');
    await storedFilesIn(other).putUnchecked(ONE, lying);
    const opened = await createLocalStore(other, TEST_SEALING).open(ONE);
    expect(opened?.size).toBe(plain.byteLength);
  });

  it('puts a file only where nothing lies yet', async () => {
    const files = storedFilesIn(root);
    await files.putUnchecked(ONE, Buffer.from('first'));
    await files.putUnchecked(ONE, Buffer.from('second!'));
    expect((await read(ONE)).toString()).toBe('first');
    expect(await readdir(join(root, '.tmp'))).toEqual([]);
  });

  it('lists the stored files in order and nothing else', async () => {
    const files = storedFilesIn(root);
    expect(await files.list()).toEqual([]);
    await files.putUnchecked(TWO, Buffer.from('two'));
    await files.putUnchecked(ONE, Buffer.from('one'));
    await writeFile(join(root, '.keys.json'), '{}');
    await writeFile(join(root, '0a', 'notes.txt'), 'x');
    await writeFile(join(root, '0a', TWO), 'in the wrong folder');
    expect(await files.list()).toEqual([ONE, TWO]);
  });

  it('says how big a file is where it lies', async () => {
    const files = storedFilesIn(root);
    expect(await files.stat(ONE)).toBeNull();
    await putBytes(createLocalStore(root, TEST_SEALING), ONE, Buffer.from('a photo'));
    const { size, mtimeMs } = await stat(pathOf(ONE));
    expect(await files.stat(ONE)).toEqual({ bytes: size, mtimeMs });
  });

  it('knows a missing file and never follows a link', async () => {
    const files = storedFilesIn(root);
    expect(await files.open(ONE)).toBeNull();
    await files.putUnchecked(ONE, Buffer.from('one'));
    await rm(pathOf(ONE));
    await symlink('/etc/hostname', pathOf(ONE));
    await expect(files.open(ONE)).rejects.toThrow();
    await expect(files.open('../x')).rejects.toThrow('invalid storage key');
  });
});

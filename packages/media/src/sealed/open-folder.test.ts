import { mkdir, mkdtemp, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createLocalStore } from '../local-store.ts';
import { putBytes, TEST_SEALING } from '../testing.ts';
import { openFolder } from './open-folder.ts';

const [ONE, TWO, THREE] = ['0a'.repeat(32), 'ff'.repeat(32), `${'cd'.repeat(32)}.jpg`] as const;

let root: string;
beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'kronaut-open-'));
});
afterEach(() => rm(root, { recursive: true, force: true }));

describe('openFolder', () => {
  const open = () =>
    openFolder({ from: join(root, 'media'), to: join(root, 'plain'), keys: TEST_SEALING.keys });

  it('writes every file by its name, from the folders of a server or side by side', async () => {
    const store = createLocalStore(join(root, 'media'), TEST_SEALING);
    const big = Buffer.alloc(200_000, 7);
    await putBytes(store, ONE, big);
    await putBytes(store, TWO, Buffer.from('two'));
    await writeFile(join(root, 'media', TWO), await readFile(join(root, 'media', 'ff', TWO)));
    await rm(join(root, 'media', 'ff'), { recursive: true });
    await writeFile(join(root, 'media', THREE), 'plain already');
    await writeFile(join(root, 'media', 'ab'.repeat(32)), '');
    await writeFile(join(root, 'media', 'notes.txt'), 'x');
    expect(await open()).toEqual({ files: 4, kept: 0, failed: new Map() });
    expect(await open()).toEqual({ files: 0, kept: 4, failed: new Map() });
    expect(await readFile(join(root, 'plain', ONE))).toEqual(big);
    expect((await readFile(join(root, 'plain', TWO))).toString()).toBe('two');
    expect((await readFile(join(root, 'plain', THREE))).toString()).toBe('plain already');
    expect((await stat(join(root, 'plain', ONE))).mode & 0o777).toBe(0o600);
  });

  it('goes on after a file that doesn’t open, and never writes over one', async () => {
    const store = createLocalStore(join(root, 'media'), TEST_SEALING);
    await putBytes(store, ONE, Buffer.alloc(200_000, 7));
    await putBytes(store, TWO, Buffer.from('two'));
    const path = join(root, 'media', '0a', ONE);
    const bytes = await readFile(path);
    bytes[150_000] = (bytes[150_000] ?? 0) ^ 1;
    await writeFile(path, bytes);
    const first = await open();
    expect([first.files, [...first.failed.keys()]]).toEqual([1, [ONE]]);
    expect(await readdir(join(root, 'plain'))).toEqual([TWO]);
    await mkdir(join(root, 'plain'), { recursive: true });
    await writeFile(join(root, 'plain', TWO), 'mine');
    const second = await open();
    expect([second.files, second.kept, [...second.failed.keys()]]).toEqual([0, 1, [ONE]]);
    expect(await readdir(join(root, 'plain'))).toEqual([TWO]);
    expect((await readFile(join(root, 'plain', TWO))).toString()).toBe('mine');
  });

  it('never takes an encrypted file for one that it wrote, as in one and the same folder', async () => {
    await putBytes(createLocalStore(join(root, 'media'), TEST_SEALING), ONE, Buffer.from('one'));
    const folder = join(root, 'media', '0a');
    const { files, kept, failed } = await openFolder({
      ...{ from: folder, to: folder, keys: TEST_SEALING.keys },
    });
    expect([files, kept, [...failed.keys()]]).toEqual([0, 0, [ONE]]);
    expect(failed.get(ONE)?.message).toContain('not a plain one');
  });
});

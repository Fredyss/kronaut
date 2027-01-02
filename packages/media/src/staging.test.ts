import {
  copyFile,
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  rm,
  stat,
  truncate,
  utimes,
  writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createStaging, type Staging } from './staging.ts';
import { stagePart, TEST_SEALING } from './testing.ts';

const KEY = 'ab'.repeat(32);
const ONE = { key: KEY, part: 1 };
let root: string;
let staging: Staging;

async function joined(): Promise<Buffer> {
  const chunks: Uint8Array[] = [];
  for await (const chunk of staging.joined(KEY)) chunks.push(chunk);
  return Buffer.concat(chunks);
}

beforeEach(async () => {
  root = join(await mkdtemp(join(tmpdir(), 'kronaut-staging-')), '.staging');
  staging = createStaging(root, TEST_SEALING);
});

afterEach(async () => {
  await rm(join(root, '..'), { recursive: true, force: true });
});

describe('staging', () => {
  it('receives into a temp file and places it as a part', async () => {
    const temp = await staging.receive(ONE, new Uint8Array([1, 2, 3]));
    expect(temp.startsWith(join(root, '.incoming'))).toBe(true);
    expect((await stat(temp)).mode & 0o777).toBe(0o640);
    await staging.place(temp, ONE);
    const placed = join(root, KEY, '1.part');
    expect((await readFile(placed)).includes(Buffer.from([1, 2, 3]))).toBe(false);
    expect([...(await joined())]).toEqual([1, 2, 3]);
    expect((await stat(join(root, KEY))).mode & 0o777).toBe(0o750);
    expect(await readdir(join(root, '.incoming'))).toEqual([]);
    expect(staging.directory(KEY)).toBe(join(root, KEY));
  });

  it('lists part sizes and replaces a repeated part', async () => {
    expect(await staging.parts(KEY)).toEqual(new Map());
    await stagePart(staging, { key: KEY, part: 2 }, new Uint8Array(5));
    await stagePart(staging, { key: KEY, part: 1 }, new Uint8Array(4));
    await stagePart(staging, { key: KEY, part: 2 }, new Uint8Array(7));
    expect(await staging.parts(KEY)).toEqual(
      new Map([
        [1, 4],
        [2, 7],
      ]),
    );
  });

  it('discards a temp file and removes a key directory, tolerating missing ones', async () => {
    const temp = await staging.receive(ONE, new Uint8Array(2));
    await staging.discard(temp);
    await staging.discard(temp);
    expect(await readdir(join(root, '.incoming'))).toEqual([]);
    await stagePart(staging, { key: KEY, part: 1 }, new Uint8Array(2));
    await staging.remove(KEY);
    await staging.remove(KEY);
    expect(await staging.parts(KEY)).toEqual(new Map());
  });

  it('sweeps incoming temp files older than the cutoff and counts a missing dir as 0', async () => {
    const hourAgo = new Date(Date.now() - 3_600_000);
    expect(await staging.sweepIncoming(hourAgo)).toBe(0);
    const stale = await staging.receive(ONE, new Uint8Array(1));
    const fresh = await staging.workingCopy(new Uint8Array(1));
    const past = new Date(Date.now() - 2 * 3_600_000);
    await utimes(stale, past, past);
    expect(await staging.sweepIncoming(hourAgo)).toBe(1);
    expect(await readdir(join(root, '.incoming'))).toEqual([fresh.slice(-32)]);
  });

  it.each(['', 'AB'.repeat(32), 'ab'.repeat(31), '../etc', `${KEY}/x`])(
    'rejects key %j',
    async (key) => {
      expect(() => staging.directory(key)).toThrow(TypeError);
      await expect(staging.remove(key)).rejects.toThrow(TypeError);
      await expect(staging.parts(key)).rejects.toThrow(TypeError);
    },
  );

  it('rejects temp paths outside the incoming directory and bad part numbers', async () => {
    const temp = await staging.receive(ONE, new Uint8Array(1));
    await expect(staging.place(join(root, 'x'), ONE)).rejects.toThrow(TypeError);
    await expect(staging.discard('/etc/passwd')).rejects.toThrow(TypeError);
    for (const part of [0, 1.5]) {
      const target = { key: KEY, part };
      await expect(staging.place(temp, target)).rejects.toThrow(TypeError);
      await expect(staging.receive(target, new Uint8Array(1))).rejects.toThrow(TypeError);
    }
  });

  it('gives a video tool a plain copy', async () => {
    const path = await staging.workingCopy(Buffer.from('a video'));
    expect(await readFile(path, 'utf8')).toBe('a video');
    await staging.discard(path);
    expect(await readdir(join(root, '.incoming'))).toEqual([]);
  });

  it('joins the parts by their number, and only when none is missing', async () => {
    await stagePart(staging, { key: KEY, part: 10 }, Buffer.from('j'));
    for (const [index, letter] of [...'abcdefgh'].entries()) {
      await stagePart(staging, { key: KEY, part: index + 1 }, Buffer.from(letter));
    }
    await expect(joined()).rejects.toThrow('the staged parts are not contiguous');
    await stagePart(staging, { key: KEY, part: 9 }, Buffer.from('i'));
    expect((await joined()).toString()).toBe('abcdefghij');
  });

  it('never takes one part for another, and counts a damaged one as missing', async () => {
    await stagePart(staging, ONE, Buffer.from('first'));
    await stagePart(staging, { key: KEY, part: 2 }, Buffer.from('other'));
    const [first, second] = [join(root, KEY, '1.part'), join(root, KEY, '2.part')];
    await copyFile(second, first);
    expect(await staging.parts(KEY)).toEqual(new Map([[2, 5]]));
    await expect(joined()).rejects.toThrow('a part of the media file was changed');
    await truncate(second, 60);
    expect(await staging.parts(KEY)).toEqual(new Map());
  });

  it('reads the plain parts of an upload that began before the update', async () => {
    await mkdir(join(root, KEY), { recursive: true });
    await writeFile(join(root, KEY, '1.part'), 'before ');
    await stagePart(staging, { key: KEY, part: 2 }, Buffer.from('after'));
    expect(await staging.parts(KEY)).toEqual(
      new Map([
        [1, 7],
        [2, 5],
      ]),
    );
    expect((await joined()).toString()).toBe('before after');
  });

  it('lists a plain part without asking whether it is still read, and joining asks', async () => {
    const allowsPlain = vi.fn(async () => false);
    staging = createStaging(root, { ...TEST_SEALING, allowsPlain });
    await mkdir(join(root, KEY), { recursive: true });
    await writeFile(join(root, KEY, '1.part'), 'before ');
    expect(await staging.parts(KEY)).toEqual(new Map([[1, 7]]));
    expect(allowsPlain).not.toHaveBeenCalled();
    await expect(joined()).rejects.toThrow('the media file is not encrypted');
  });
});

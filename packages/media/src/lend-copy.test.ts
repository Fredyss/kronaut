import { mkdir, mkdtemp, open, readdir, rm, statfs, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SPARE_BYTES } from './disk-room.ts';
import { createLocalStore, type MediaStore } from './local-store.ts';
import { putBytes, TEST_SEALING } from './testing.ts';

vi.mock('node:fs/promises', async (original) => {
  const real = await original<typeof import('node:fs/promises')>();
  return { ...real, open: vi.fn(real.open), statfs: vi.fn(real.statfs) };
});

const KEY = '0123456789abcdef'.repeat(4);
const BYTES = 300_000;

let root: string;
let store: MediaStore;
const use = vi.fn(async (path: string) => path);

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'kronaut-lend-'));
  store = createLocalStore(root, TEST_SEALING);
  await putBytes(store, KEY, Buffer.alloc(BYTES, 7));
  vi.mocked(open).mockClear();
  vi.mocked(statfs).mockClear();
  use.mockClear();
});

afterEach(async () => {
  await rm(root, { recursive: true, force: true });
});

async function freeIs(bytes: number, meanwhile = () => undefined as unknown) {
  const stats = { ...(await statfs(root)), bavail: bytes, bsize: 1, frsize: 1 };
  vi.mocked(statfs).mockImplementationOnce(async () => {
    meanwhile();
    return stats;
  });
}

const temporaryFiles = () => readdir(join(root, '.tmp'));

// A closed file has the number -1. The garbage collector closes a forgotten one too, but much later and with a warning.
function expectAllClosed() {
  return vi.waitFor(async () => {
    const files = await Promise.all(vi.mocked(open).mock.results.map(({ value }) => value));
    expect(files.map(({ fd }) => fd)).toEqual(files.map(() => -1));
    expect(files).not.toEqual([]);
  });
}

describe('a plain copy of an encrypted file', () => {
  it('is made only when 1 GiB stays free beside it', async () => {
    await freeIs(BYTES + SPARE_BYTES - 1);
    await expect(store.withFile(KEY, use)).rejects.toMatchObject({ code: 'ENOSPC' });
    expect(use).not.toHaveBeenCalled();
    expect(await temporaryFiles()).toEqual([]);
    await expectAllClosed();
    await freeIs(BYTES + SPARE_BYTES);
    expect(await store.withFile(KEY, use)).toContain('lent-');
  });

  it('is not begun when the time is over', async () => {
    const reason = new Error('time is over');
    vi.mocked(statfs).mockClear();
    await expect(store.withFile(KEY, use, AbortSignal.abort(reason))).rejects.toBe(reason);
    expect(statfs).not.toHaveBeenCalled();
    expect(use).not.toHaveBeenCalled();
    await expectAllClosed();
  });

  it('is given up in the middle when the time is over, and leaves nothing', async () => {
    const reason = new Error('time is over');
    const time = new AbortController();
    await freeIs(BYTES + SPARE_BYTES, () => time.abort(reason));
    await expect(store.withFile(KEY, use, time.signal)).rejects.toBe(reason);
    expect(use).not.toHaveBeenCalled();
    expect(await temporaryFiles()).toEqual([]);
  });

  it('is not needed for a file that is still plain', async () => {
    const plain = KEY.replace('01', 'fe');
    await mkdir(join(root, 'fe'));
    await writeFile(join(root, 'fe', plain), 'plain');
    expect(await store.withFile(plain, use)).toBe(join(root, 'fe', plain));
    expect(statfs).not.toHaveBeenCalled();
  });
});

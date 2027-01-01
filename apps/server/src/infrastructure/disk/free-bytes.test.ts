import { statfs } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { expect, it, vi } from 'vitest';
import { freeBytes } from './free-bytes.ts';

vi.mock('node:fs/promises', async (original) => {
  const real = await original<typeof import('node:fs/promises')>();
  return { ...real, statfs: vi.fn(real.statfs) };
});

it.each([
  ['the fragment size, which can be smaller than the block size', 4096, 4096],
  ['the block size where no fragment size is given', 0, 1024 ** 2],
])('counts free blocks in %s', async (_unit, frsize, unit) => {
  const stats = { ...(await statfs(tmpdir())), bavail: 1000, bsize: 1024 ** 2, frsize };
  vi.mocked(statfs).mockResolvedValueOnce(stats);
  expect(await freeBytes(tmpdir())).toBe(1000 * unit);
});

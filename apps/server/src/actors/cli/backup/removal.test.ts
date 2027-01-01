import { mkdir, mkdtemp, rm, unlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it, onTestFinished, vi } from 'vitest';
import { remove } from './removal.ts';

vi.mock('node:fs/promises', async (original) => {
  const real = await original<typeof import('node:fs/promises')>();
  return { ...real, rm: vi.fn(real.rm), unlink: vi.fn(real.unlink) };
});

const refused = (code: string) => Object.assign(new Error(code), { code });

it('says EPERM for a file that may not be deleted, alone or in a folder', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'kronaut-removal-'));
  onTestFinished(() => rm(dir, { recursive: true, force: true }));
  await writeFile(join(dir, 'file'), 'x');
  await mkdir(join(dir, 'folder'));
  vi.mocked(unlink).mockRejectedValueOnce(refused('EPERM'));
  await expect(remove(join(dir, 'file'))).rejects.toMatchObject({ code: 'EPERM' });
  vi.mocked(rm).mockRejectedValueOnce(refused('ENOTDIR'));
  await expect(remove(join(dir, 'folder'))).rejects.toMatchObject({ code: 'EPERM' });
  await remove(join(dir, 'nothing'));
});

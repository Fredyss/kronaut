import { randomBytes } from 'node:crypto';
import { lstat, mkdtemp, readdir, rm, truncate } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createLocalStore } from '@kronaut/media';
import { pino } from 'pino';
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import { requireRoom } from './disk-room.ts';

vi.mock('node:fs/promises', async (original) => {
  const real = await original<typeof import('node:fs/promises')>();
  return { ...real, lstat: vi.fn(real.lstat), readdir: vi.fn(real.readdir) };
});

const GIB = 1024 ** 3;
const NEW = `${'ab'.repeat(32)}.jpg`;
const DAMAGED = `${'cd'.repeat(32)}.jpg`;
const OTHER = `${'ef'.repeat(32)}.jpg`;
const LIST_BYTES = 2 * 400;

let work: string;

beforeEach(async () => {
  work = await mkdtemp(join(tmpdir(), 'kronaut-room-'));
});

afterEach(async () => {
  await rm(work, { recursive: true, force: true });
});

const needs = () => ({
  ...{ backupDir: work, mediaDir: join(work, 'media') },
  ...{ last: new Map(), dumpBytes: 1000, logger: pino({ level: 'silent' }) },
});

describe('requireRoom', () => {
  it('keeps at most 1 GiB free', async () => {
    const big = createLocalStore(needs().mediaDir);
    await big.putUnchecked(NEW, randomBytes(500));
    await truncate(join(needs().mediaDir, NEW.slice(0, 2), NEW), 3 * GIB);
    const needed = 1000 + LIST_BYTES + 4 * GIB;
    await expect(requireRoom(needs(), async () => needed - 1)).rejects.toThrow('not enough free');
    await requireRoom(needs(), async () => needed);
  });

  it('names the stored file or folder that the disk cannot look at', async () => {
    const lines: unknown[] = [];
    const logger = pino({ base: null }, { write: (line: string) => lines.push(JSON.parse(line)) });
    await createLocalStore(needs().mediaDir).putUnchecked(NEW, randomBytes(500));
    vi.mocked(lstat).mockRejectedValueOnce(Object.assign(new Error('EIO'), { code: 'EIO' }));
    const ask = () => requireRoom({ ...needs(), logger }, async () => 0);
    await expect(ask()).rejects.toThrow('EIO');
    const real = await vi.importActual<typeof import('node:fs/promises')>('node:fs/promises');
    const refuse = (async (path: string, options: { withFileTypes: true }) => {
      if (path.endsWith('ab')) throw Object.assign(new Error('EIO'), { code: 'EIO' });
      return await real.readdir(path, options);
    }) as unknown as typeof readdir;
    vi.mocked(readdir).mockImplementation(refuse);
    onTestFinished(() => void vi.mocked(readdir).mockImplementation(real.readdir));
    await expect(ask()).rejects.toThrow('EIO');
    expect(lines).toMatchObject([
      { key: NEW, error: 'EIO', msg: 'cannot back up a stored media file' },
      { dir: 'ab', error: 'EIO', msg: 'cannot list the stored media files' },
    ]);
  });

  it('counts the dump, the list in both places, the new files and as much again', async () => {
    await createLocalStore(needs().mediaDir).putUnchecked(NEW, randomBytes(500));
    const needed = 1000 + LIST_BYTES + 500 + 500;
    await expect(requireRoom(needs(), async () => needed - 1)).rejects.toThrow('not enough free');
    await requireRoom(needs(), async () => needed);
  });

  it('asks again before a copy it did not count, and leaves room for the others and a reserve for all', async () => {
    await createLocalStore(needs().mediaDir).putUnchecked(NEW, randomBytes(500));
    const archive = 1000 + LIST_BYTES;
    let free = archive + 500 + 500;
    const hasRoom = await requireRoom(needs(), async () => free);
    free = archive + 500 + 300 + 800 - 1;
    expect(await hasRoom(DAMAGED, 300)).toBe(false);
    free += 1;
    expect(await hasRoom(DAMAGED, 300)).toBe(true);
    expect(await hasRoom(NEW, 500)).toBe(true);
    free = archive + 300 + 1100 - 1;
    expect(await hasRoom(OTHER, 300)).toBe(false);
    free += 1;
    expect(await hasRoom(OTHER, 300)).toBe(true);
  });
});

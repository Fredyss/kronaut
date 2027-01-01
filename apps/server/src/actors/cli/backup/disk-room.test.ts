import { randomBytes } from 'node:crypto';
import { lstat, mkdir, mkdtemp, readdir, rm, truncate, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createLocalStore, storedFilesIn } from '@kronaut/media';
import { putBytes, TEST_SEALING } from '@kronaut/media/testing';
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
const LIST_BYTES = 2 * 500;
const PHOTO = randomBytes(500);
let work: string;

beforeEach(async () => {
  work = await mkdtemp(join(tmpdir(), 'kronaut-room-'));
});

afterEach(async () => {
  await rm(work, { recursive: true, force: true });
});

const needs = () => ({
  ...{ backupDir: work, files: storedFilesIn(join(work, 'media')) },
  ...{ last: new Map(), dumpBytes: 1000, logger: pino({ level: 'silent' }) },
});

describe('requireRoom', () => {
  it('keeps at most 1 GiB free', async () => {
    await needs().files.putUnchecked(NEW, randomBytes(500));
    await truncate(join(work, 'media', NEW.slice(0, 2), NEW), 3 * GIB);
    const needed = 1000 + LIST_BYTES + 4 * GIB;
    await expect(requireRoom(needs(), async () => needed - 1)).rejects.toThrow('not enough free');
    await requireRoom(needs(), async () => needed);
  });

  it('names the stored file or folder that the disk cannot look at', async () => {
    const lines: unknown[] = [];
    const logger = pino({ base: null }, { write: (line: string) => lines.push(JSON.parse(line)) });
    await needs().files.putUnchecked(NEW, randomBytes(500));
    vi.mocked(lstat).mockRejectedValueOnce(Object.assign(new Error('EIO'), { code: 'EIO' }));
    const ask = () => requireRoom({ ...needs(), logger }, async () => 0);
    await expect(ask()).rejects.toThrow('EIO');
    const real = await vi.importActual<typeof import('node:fs/promises')>('node:fs/promises');
    const refuse = (async (path: string, options: { withFileTypes: true }) => {
      if (path.endsWith('ab')) throw Object.assign(new Error('EIO'), { code: 'EIO', path });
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
    await needs().files.putUnchecked(NEW, randomBytes(500));
    const needed = 1000 + LIST_BYTES + 500 + 500;
    await expect(requireRoom(needs(), async () => needed - 1)).rejects.toThrow('not enough free');
    await requireRoom(needs(), async () => needed);
  });

  it('asks again before a copy it did not count, and leaves room for the others and a reserve for all', async () => {
    await needs().files.putUnchecked(NEW, randomBytes(500));
    const archive = 1000 + LIST_BYTES;
    let free = archive + 500 + 500;
    const hasRoom = await requireRoom(needs(), async () => free);
    free = archive + 500 + 300 + 800 - 1;
    expect(await hasRoom(DAMAGED, 300, false)).toBe(false);
    free += 1;
    expect(await hasRoom(DAMAGED, 300, false)).toBe(true);
    expect(await hasRoom(NEW, 500, false)).toBe(true);
    free = archive + 300 + 1100 - 1;
    expect(await hasRoom(OTHER, 300, false)).toBe(false);
    free += 1;
    expect(await hasRoom(OTHER, 300, false)).toBe(true);
  });

  // The file is encrypted by now, so its last copy has another size.
  async function copiedBefore(key: string, bytes: number) {
    const name = key.slice(0, 64);
    const dir = join(work, 'media-copies', name.slice(0, 2));
    await mkdir(dir, { recursive: true });
    await writeFile(join(dir, `${name}.age`), randomBytes(700));
    return { key, bytes, mtimeMs: 0, name, sealedBytes: 700, sealedSha256: 'ab'.repeat(32) };
  }

  async function encryptedSince() {
    await putBytes(createLocalStore(join(work, 'media'), TEST_SEALING), NEW, PHOTO);
    const live = (await needs().files.stat(NEW))?.bytes ?? 0;
    return { live, needed: { ...needs(), last: new Map([[NEW, await copiedBefore(NEW, 500)]]) } };
  }

  it('doesn’t count a file with a copy, even when its bytes changed since', async () => {
    const { live, needed } = await encryptedSince();
    const enough = 1000 + LIST_BYTES;
    const hasRoom = await requireRoom(needed, async () => enough);
    expect(await hasRoom(NEW, live, false)).toBe(false);
    await expect(requireRoom({ ...needed, last: new Map() }, async () => enough)).rejects.toThrow(
      'not enough free',
    );
    await truncate(join(work, 'media-copies', NEW.slice(0, 2), `${NEW.slice(0, 64)}.age`), 699);
    await expect(requireRoom(needed, async () => enough)).rejects.toThrow('not enough free');
  });

  it('makes a copy that can wait only while as much stays free as all files take', async () => {
    const { live, needed } = await encryptedSince();
    await needed.files.putUnchecked(OTHER, randomBytes(5000));
    needed.last.set(OTHER, await copiedBefore(OTHER, 5000));
    let free = 1000 + 2 * LIST_BYTES + live + (live + 5000) - 1;
    const hasRoom = await requireRoom(needed, async () => free);
    expect(await hasRoom(NEW, live, true)).toBe(false);
    free += 1;
    expect(await hasRoom(NEW, live, true)).toBe(true);
  });
});

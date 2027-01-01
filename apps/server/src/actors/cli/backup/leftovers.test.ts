import {
  chmod,
  mkdir,
  mkdtemp,
  open,
  readdir,
  rm,
  unlink,
  utimes,
  writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pino } from 'pino';
import { Temporal } from 'temporal-polyfill';
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import { clearLeftovers, removeStaleWorkDirs } from './leftovers.ts';

vi.mock('node:fs/promises', async (original) => {
  const real = await original<typeof import('node:fs/promises')>();
  return { ...real, rm: vi.fn(real.rm), unlink: vi.fn(real.unlink), open: vi.fn(real.open) };
});

const NOW = Temporal.Instant.from('2026-10-26T04:00:00Z');
const logger = pino({ level: 'silent' });
const HELD = { now: NOW, logger, holdsLock: true } as const;

let dir: string;

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'kronaut-run-'));
});

afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

function ago(minutes: number): Date {
  return new Date(NOW.subtract({ minutes }).epochMilliseconds);
}

async function keepStuck(name: string): Promise<void> {
  const real = await vi.importActual<typeof import('node:fs/promises')>('node:fs/promises');
  const refuse = (path: unknown) => {
    if (String(path).endsWith(name)) throw Object.assign(new Error('denied'), { code: 'EACCES' });
  };
  vi.mocked(rm).mockImplementation(async (path, options) => {
    refuse(path);
    await real.rm(path, options);
  });
  vi.mocked(unlink).mockImplementation(async (path) => {
    refuse(path);
    await real.unlink(path);
  });
  onTestFinished(() => {
    vi.mocked(rm).mockImplementation(real.rm);
    vi.mocked(unlink).mockImplementation(real.unlink);
  });
}

async function entry(
  name: string,
  ageMinutes: number,
  kind: 'dir' | 'file',
  dumpAgeMinutes = ageMinutes,
): Promise<void> {
  const path = join(dir, name);
  if (kind === 'dir') {
    await mkdir(path);
    const dump = join(path, 'db.dump');
    await writeFile(dump, 'plaintext');
    await utimes(dump, ago(dumpAgeMinutes), ago(dumpAgeMinutes));
  } else {
    await writeFile(path, 'x');
  }
  await utimes(path, ago(ageMinutes), ago(ageMinutes));
}

describe('removeStaleWorkDirs', () => {
  it('removes only export work dirs older than an hour', async () => {
    await entry('.kronaut-export-old', 61, 'dir');
    await entry('.kronaut-export-fresh', 5, 'dir');
    await entry('.kronaut-export-file', 120, 'file');
    await entry('other-dir', 120, 'dir');
    await entry('kronaut-20261025T033000Z.age', 120, 'file');
    await removeStaleWorkDirs(dir, NOW, logger);
    expect((await readdir(dir)).sort()).toEqual([
      '.kronaut-export-file',
      '.kronaut-export-fresh',
      'kronaut-20261025T033000Z.age',
      'other-dir',
    ]);
  });

  it('keeps a work dir whose dump is still being written', async () => {
    await entry('.kronaut-export-dumping', 90, 'dir', 2);
    await removeStaleWorkDirs(dir, NOW, logger);
    expect(await readdir(dir)).toEqual(['.kronaut-export-dumping']);
  });

  it('removes nothing while another export is writing its archive', async () => {
    await entry('.kronaut-export-archiving', 90, 'dir');
    await entry('kronaut-20261026T023000Z.age.partial', 1, 'file');
    await removeStaleWorkDirs(dir, NOW, logger);
    expect((await readdir(dir)).sort()).toEqual([
      '.kronaut-export-archiving',
      'kronaut-20261026T023000Z.age.partial',
    ]);
  });

  it('logs instead of throwing when the dir cannot be read', async () => {
    await expect(removeStaleWorkDirs(join(dir, 'missing'), NOW, logger)).resolves.toBeUndefined();
  });
});

describe('clearLeftovers', () => {
  const partial = 'kronaut-20261026T023000Z.age.partial';

  it('clears the other unfinished copies when one cannot be removed', async () => {
    await keepStuck('.new-a');
    for (const name of ['.new-a', '.new-b']) {
      await mkdir(join(dir, 'media-copies', name), { recursive: true });
    }
    await clearLeftovers(dir, HELD);
    expect(await readdir(join(dir, 'media-copies'))).toEqual(['.new-a']);
  });

  it('removes a dead archive and an old work dir dated in the future', async () => {
    await entry('.kronaut-export-old', 61, 'dir');
    await entry(partial, -9000, 'file');
    await clearLeftovers(dir, HELD);
    expect(await readdir(dir)).toEqual([]);
  });

  it('goes by the clock of the disk, which can be hours behind', async () => {
    const real = await vi.importActual<typeof import('node:fs/promises')>('node:fs/promises');
    vi.mocked(open).mockImplementationOnce(async (path, flags, mode) => {
      const handle = await real.open(path, flags, mode);
      const mtimeMs = Date.now() - 90 * 60 * 1000;
      return Object.assign(handle, { stat: async () => ({ mtimeMs }) }) as typeof handle;
    });
    await mkdir(join(dir, 'media-copies'));
    await entry('media-copies/.new-live', 91, 'dir');
    await clearLeftovers(dir, { now: NOW, logger });
    expect(await readdir(join(dir, 'media-copies'))).toEqual(['.new-live']);
    expect(await readdir(dir)).toEqual(['media-copies']);
  });

  it('removes nothing without the lock when the disk does not tell its time', async () => {
    vi.mocked(open).mockRejectedValueOnce(Object.assign(new Error('denied'), { code: 'EACCES' }));
    await entry('.kronaut-export-a', 61, 'dir');
    await clearLeftovers(dir, { now: NOW, logger });
    expect(await readdir(dir)).toEqual(['.kronaut-export-a']);
  });

  it('still clears with the lock when the disk does not tell its time, as a full one may not', async () => {
    vi.mocked(open).mockRejectedValueOnce(Object.assign(new Error('full'), { code: 'ENOSPC' }));
    await mkdir(join(dir, 'media-copies'));
    await entry('.kronaut-export-a', 61, 'dir');
    await entry('media-copies/.new-dead', 1, 'dir');
    await clearLeftovers(dir, HELD);
    expect(await readdir(dir)).toEqual(['media-copies']);
    expect(await readdir(join(dir, 'media-copies'))).toEqual([]);
  });

  it('reads the time of the disk in two clean-ups at once', async () => {
    const errors: unknown[] = [];
    const heard = pino({ base: null }, { write: (line: string) => errors.push(line) });
    for (let round = 0; round < 20; round += 1) {
      await Promise.all([1, 2].map(() => clearLeftovers(dir, { now: NOW, logger: heard })));
    }
    expect(errors).toEqual([]);
    expect(await readdir(dir)).toEqual([]);
  });

  it('says why a file in a work dir may not be deleted', async () => {
    const lines: unknown[] = [];
    const heard = pino({ base: null }, { write: (line: string) => lines.push(JSON.parse(line)) });
    await entry('.kronaut-export-a', 61, 'dir');
    vi.mocked(rm).mockRejectedValueOnce(Object.assign(new Error('refused'), { code: 'ENOTDIR' }));
    await removeStaleWorkDirs(dir, NOW, heard);
    expect(lines).toEqual([expect.objectContaining({ error: 'EPERM' })]);
  });

  it('never throws, also when the folder cannot be read', async () => {
    await expect(clearLeftovers(join(dir, 'missing'), HELD)).resolves.toBeUndefined();
  });

  it('removes the other work dirs when one cannot be removed', async () => {
    await keepStuck('.kronaut-export-a');
    await entry('.kronaut-export-a', 61, 'dir');
    await entry('.kronaut-export-b', 61, 'dir');
    await clearLeftovers(dir, HELD);
    expect(await readdir(dir)).toEqual(['.kronaut-export-a']);
  });

  it('leaves the copies of a backup that starts while it clears', async () => {
    const copies = join(dir, 'media-copies');
    await mkdir(copies);
    await entry('media-copies/.new-old', 61, 'dir');
    await entry('.kronaut-export-old', 61, 'dir');
    const real = await vi.importActual<typeof import('node:fs/promises')>('node:fs/promises');
    vi.mocked(rm).mockImplementation(async (path, options) => {
      if (String(path).endsWith('-old')) {
        await mkdir(join(copies, '.new-live'), { recursive: true });
      }
      await real.rm(path, options);
    });
    onTestFinished(() => void vi.mocked(rm).mockImplementation(real.rm));
    await clearLeftovers(dir, { now: NOW, logger });
    expect(await readdir(copies)).toEqual(['.new-live']);
  });

  it('goes on after a step that fails, but without the lock only once it knows that no run is on', async () => {
    await writeFile(join(dir, 'media-copies'), 'not a folder');
    await entry(partial, 61, 'file');
    await clearLeftovers(dir, { now: NOW, logger });
    expect(await readdir(dir)).toContain(partial);
    await clearLeftovers(dir, HELD);
    expect(await readdir(dir)).toEqual(['media-copies']);
  });

  it('removes the other dead archives when one cannot be removed', async () => {
    await keepStuck('kronaut-20261025T023000Z.age.partial');
    await entry('kronaut-20261025T023000Z.age.partial', 1500, 'file');
    await entry(partial, 61, 'file');
    await clearLeftovers(dir, HELD);
    expect(await readdir(dir)).toEqual(['kronaut-20261025T023000Z.age.partial']);
  });

  it.each([
    ['removes a dead archive beside an old work dir that is stuck', 61, 61, false],
    ['keeps an archive while an export dumps the database', 90, 2, true],
    [
      'keeps an archive while a work dir has one fresh date and one from a wrong clock',
      -9000,
      2,
      true,
    ],
    [
      'keeps an archive beside a work dir on a disk whose clock is two hours ahead',
      -120,
      -120,
      true,
    ],
    ['removes a dead archive beside a work dir from a wrong clock', -9000, -9000, false],
  ])('%s', async (_what, ageMinutes, dumpAgeMinutes, kept) => {
    await entry('.kronaut-export-stuck', ageMinutes, 'dir', dumpAgeMinutes);
    await entry(partial, 90, 'file');
    await clearLeftovers(dir, HELD);
    expect((await readdir(dir)).includes(partial)).toBe(kept);
  });

  it.each([
    ['clears old ones', [61, 61, 61], []],
    ['leaves all while copies are made', [61, 61, 5], ['.new-a', partial]],
    ['leaves all while an archive is written', [61, 5, 61], ['.new-a', partial]],
    ['leaves all while the database is dumped', [5, 61, 61], ['.new-a', partial]],
  ])('without the lock %s', async (_what, ages, left) => {
    const [workDir = 0, archive = 0, copies = 0] = ages;
    await mkdir(join(dir, 'media-copies'));
    await entry('.kronaut-export-a', workDir, 'dir');
    await entry(partial, archive, 'file');
    await entry('media-copies/.new-a', copies, 'dir');
    await clearLeftovers(dir, { now: NOW, logger });
    const names = [...(await readdir(join(dir, 'media-copies'))), ...(await readdir(dir))];
    expect(names.filter((name) => name === '.new-a' || name === partial)).toEqual(left);
    expect(names.includes('.kronaut-export-a')).toBe(left.length > 0);
  });

  it.skipIf(process.getuid?.() === 0).each([
    ['a day old', 24 * 60 + 1, false],
    ['two hours old', 120, true],
  ])('goes by the date of a work dir it cannot look into: %s', async (_age, minutes, kept) => {
    const closed = join(dir, '.kronaut-export-closed');
    await entry('.kronaut-export-closed', minutes, 'dir');
    await chmod(closed, 0);
    await entry(partial, 90, 'file');
    await clearLeftovers(dir, HELD);
    await chmod(closed, 0o700);
    expect((await readdir(dir)).includes(partial)).toBe(kept);
  });

  it.skipIf(process.getuid?.() === 0)(
    'goes on when unfinished copies cannot be removed',
    async () => {
      const stuck = join(dir, 'media-copies', '.new-stuck');
      await mkdir(stuck, { recursive: true });
      await writeFile(join(stuck, 'copy'), 'x');
      await chmod(stuck, 0o500);
      await entry('kronaut-20261026T023000Z.age.partial', 61, 'file');
      await clearLeftovers(dir, HELD);
      expect(await readdir(dir)).toEqual(['media-copies']);
      expect(await readdir(stuck)).toEqual(['copy']);
      await chmod(stuck, 0o700);
    },
  );
});

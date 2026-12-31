import { chmod, mkdir, mkdtemp, readdir, rm, stat, utimes, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pino } from 'pino';
import { Temporal } from 'temporal-polyfill';
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import { formatMediaList } from './media-list.ts';
import { archiveName, listNameOf } from './rotation.ts';
import { clearLeftovers, removeStaleWorkDirs, rotate } from './run.ts';

vi.mock('node:fs/promises', async (original) => {
  const real = await original<typeof import('node:fs/promises')>();
  return { ...real, rm: vi.fn(real.rm) };
});

const NOW = Temporal.Instant.from('2026-10-26T04:00:00Z');
const logger = pino({ level: 'silent' });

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
  vi.mocked(rm).mockImplementation(async (path, options) => {
    if (String(path).endsWith(name)) throw Object.assign(new Error('denied'), { code: 'EACCES' });
    await real.rm(path, options);
  });
  onTestFinished(() => void vi.mocked(rm).mockImplementation(real.rm));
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
    await clearLeftovers(dir, NOW, logger);
    expect(await readdir(join(dir, 'media-copies'))).toEqual(['.new-a']);
  });

  it('removes the other dead archives when one cannot be removed', async () => {
    await keepStuck('kronaut-20261025T023000Z.age.partial');
    await entry('kronaut-20261025T023000Z.age.partial', 1500, 'file');
    await entry(partial, 61, 'file');
    await clearLeftovers(dir, NOW, logger);
    expect(await readdir(dir)).toEqual(['kronaut-20261025T023000Z.age.partial']);
  });

  it.each([
    ['removes a dead archive beside an old work dir that is stuck', 61, 61, false],
    ['keeps an archive while an export dumps the database', 90, 2, true],
  ])('%s', async (_what, ageMinutes, dumpAgeMinutes, kept) => {
    await entry('.kronaut-export-stuck', ageMinutes, 'dir', dumpAgeMinutes);
    await entry(partial, 90, 'file');
    await clearLeftovers(dir, NOW, logger);
    expect((await readdir(dir)).includes(partial)).toBe(kept);
  });

  it.skipIf(process.getuid?.() === 0).each([
    ['a day old', 24 * 60 + 1, false],
    ['two hours old', 120, true],
  ])('goes by the date of a work dir it cannot look into: %s', async (_age, minutes, kept) => {
    const closed = join(dir, '.kronaut-export-closed');
    await entry('.kronaut-export-closed', minutes, 'dir');
    await chmod(closed, 0);
    await entry(partial, 90, 'file');
    await clearLeftovers(dir, NOW, logger);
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
      await clearLeftovers(dir, NOW, logger);
      expect(await readdir(dir)).toEqual(['media-copies']);
      expect(await readdir(stuck)).toEqual(['copy']);
      await chmod(stuck, 0o700);
    },
  );
});

describe('rotate', () => {
  it('removes the other old backups and copies when one cannot be removed', async () => {
    const day = (d: number) => `kronaut-202609${String(d).padStart(2, '0')}T033000Z.age`;
    const old = [day(1), day(2)];
    const days = [0, 1, 2, 3, 4, 5, 6, 14, 21, 28, 35];
    const kept = days.map((ago) => archiveName(NOW.subtract({ hours: 24 * ago })));
    for (const name of [...old, ...kept]) await writeFile(join(dir, name), '');
    let list = '';
    for await (const line of formatMediaList('age1', (async function* () {})())) list += line;
    for (const name of kept) await writeFile(join(dir, listNameOf(name)), list);
    const copy = join(dir, 'media-copies', 'aa', `${'a'.repeat(64)}.age`);
    await mkdir(join(copy, '..'), { recursive: true });
    await writeFile(copy, 'x');
    await keepStuck(day(2));
    await rotate({ logger, now: NOW }, dir, async () => {});
    const left = await readdir(dir);
    expect(old.filter((name) => left.includes(name))).toEqual([day(2)]);
    await expect(stat(copy)).rejects.toThrow('ENOENT');
  });

  it('removes the other copies when one cannot be removed, and names it', async () => {
    const stuck = `${'a'.repeat(64)}.age`;
    const shard = join(dir, 'media-copies', 'aa');
    await mkdir(shard, { recursive: true });
    for (const name of [stuck, `${'a'.repeat(63)}b.age`]) await writeFile(join(shard, name), 'x');
    await keepStuck(stuck);
    const logs: unknown[] = [];
    const recording = pino({}, { write: (line: string) => logs.push(JSON.parse(line)) });
    await rotate({ logger: recording, now: NOW }, dir, async () => {});
    expect(await readdir(shard)).toEqual([stuck]);
    expect(logs).toMatchObject([
      { level: 50, name: stuck, error: 'EACCES' },
      { level: 30, copies: 1 },
    ]);
  });
});

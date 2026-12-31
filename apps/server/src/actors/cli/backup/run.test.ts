import { mkdir, mkdtemp, readdir, rm, stat, utimes, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pino } from 'pino';
import { Temporal } from 'temporal-polyfill';
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import { formatMediaList } from './media-list.ts';
import { spawnPgTools } from './pg-tools.ts';
import { archiveName, listNameOf } from './rotation.ts';
import { rotate, runBackup } from './run.ts';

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

async function keepStuck(name: string): Promise<void> {
  const real = await vi.importActual<typeof import('node:fs/promises')>('node:fs/promises');
  vi.mocked(rm).mockImplementation(async (path, options) => {
    if (String(path).endsWith(name)) throw Object.assign(new Error('denied'), { code: 'EACCES' });
    await real.rm(path, options);
  });
  onTestFinished(() => void vi.mocked(rm).mockImplementation(real.rm));
}

describe('runBackup', () => {
  it('clears leftovers without a database, also when the deletion log cannot be copied', async () => {
    const unfinished = join(dir, 'media-copies', '.new-a');
    await mkdir(unfinished, { recursive: true });
    await utimes(unfinished, new Date(0), new Date(0));
    await mkdir(join(dir, 'deletions.jsonl'));
    const deletionLog = join(dir, 'live.jsonl');
    await writeFile(deletionLog, '{"a":1}\n');
    const pg = spawnPgTools();
    const away = { migrationUrl: 'postgres://nobody@127.0.0.1:1/none', recipient: 'age1', pg };
    const deps = { ...away, mediaDir: join(dir, 'none'), deletionLog, now: NOW, logger };
    await expect(runBackup(deps, dir)).rejects.toThrow('ECONNREFUSED');
    expect(await readdir(join(dir, 'media-copies'))).toEqual([]);
  });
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

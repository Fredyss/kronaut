import { mkdtemp, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pino } from 'pino';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { stageCopies } from './media-copies.ts';

const FIRST = 'a'.repeat(64);
const SECOND = 'b'.repeat(64);
const LIST = 'kronaut-20261026T040000Z.media';

let dir: string;

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'kronaut-copies-'));
});

afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

async function files(): Promise<string[]> {
  const entries = await readdir(dir, { recursive: true, withFileTypes: true });
  return entries
    .filter((entry) => entry.isFile())
    .map((entry) => entry.name)
    .sort();
}

async function failAtTheSecond(replaced = new Map()) {
  const staging = await stageCopies(dir, pino({ level: 'silent' }));
  for (const name of [FIRST, SECOND]) await writeFile(join(staging.dir, `${name}.age`), 'x');
  await writeFile(join(dir, 'media-copies', 'bb'), 'in the way');
  await writeFile(join(dir, 'list'), 'list');
  const list = { from: join(dir, 'list'), to: join(dir, LIST) };
  await expect(staging.publish(list, replaced)).rejects.toThrow('EEXIST');
  expect(await files()).toEqual([`${FIRST}.age`, `${SECOND}.age`, 'bb', LIST, 'list'].sort());
  return staging;
}

describe('stageCopies', () => {
  it('takes back what it had put in place when a later copy fails', async () => {
    const staging = await failAtTheSecond();
    await staging.undo(async () => {});
    await staging.discard();
    expect(await files()).toEqual(['bb', 'list']);
  });

  it('never takes back a copy that took the place of another, as older backups list it', async () => {
    const staging = await failAtTheSecond(new Map([[FIRST, { key: 'a', damaged: false }]]));
    await staging.undo(async () => {});
    await staging.discard();
    expect(await files()).toEqual([`${FIRST}.age`, 'bb', 'list']);
  });

  it('leaves the copies and their list when the lock is lost, as another run may use them', async () => {
    const staging = await failAtTheSecond();
    await expect(staging.undo(() => Promise.reject(new Error('lost')))).rejects.toThrow('lost');
    await staging.discard();
    expect(await files()).toEqual([`${FIRST}.age`, 'bb', LIST, 'list'].sort());
  });
});

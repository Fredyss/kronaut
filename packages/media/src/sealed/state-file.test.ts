import { randomBytes } from 'node:crypto';
import { mkdtemp, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { fingerprintOf, mediaKeyFaults, mediaKeys } from './keys.ts';
import { mediaStateIn, writeMediaState } from './state-file.ts';

const [first, second] = [randomBytes(32), randomBytes(32)];
const one = mediaKeys(new Map([[1, first]]));
const both = mediaKeys(
  new Map([
    [1, first],
    [2, second],
  ]),
);
const known = new Map([[1, fingerprintOf(first)]]);
const knownBoth = new Map([...known, [2, fingerprintOf(second)] as const]);

let dir: string;
beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'kronaut-state-'));
});
afterEach(() => rm(dir, { recursive: true, force: true }));

const file = () => join(dir, '.keys.json');

async function edit(change: (text: string) => string): Promise<void> {
  await writeFile(file(), change(await readFile(file(), 'utf8')));
}

describe('the media keys against their fingerprints', () => {
  it('names each version that is missing or another one, in order', async () => {
    expect(await mediaKeyFaults(both, knownBoth)).toEqual([]);
    expect(await mediaKeyFaults(both, known)).toEqual([]);
    const other = mediaKeys(new Map([[2, randomBytes(32)]]));
    expect(await mediaKeyFaults(other, knownBoth)).toEqual([
      { version: 1, problem: 'missing' },
      { version: 2, problem: 'different' },
    ]);
  });
});

describe('the state file of the media folder', () => {
  it('tells the media server what the database says', async () => {
    const current = mediaStateIn(dir, both);
    await writeMediaState(dir, both, { fingerprints: knownBoth, allowsPlain: true });
    expect(await current()).toEqual({ fingerprints: knownBoth, allowsPlain: true });
    await writeMediaState(dir, both, { fingerprints: knownBoth, allowsPlain: false });
    expect((await current()).allowsPlain).toBe(false);
    expect(await readdir(join(dir, '.tmp'))).toEqual([]);
  });

  it('is left alone when it says the same already', async () => {
    const state = { fingerprints: known, allowsPlain: true };
    await writeMediaState(dir, one, state);
    const { ino } = await stat(file());
    await writeMediaState(dir, one, state);
    expect((await stat(file())).ino).toBe(ino);
  });

  it('is found once it is there', async () => {
    const current = mediaStateIn(dir, one);
    await expect(current()).rejects.toThrow('it is missing');
    await writeMediaState(dir, one, { fingerprints: known, allowsPlain: false });
    expect((await current()).allowsPlain).toBe(false);
  });

  it('is refused once somebody allowed plain files in it', async () => {
    await writeMediaState(dir, one, { fingerprints: known, allowsPlain: false });
    await edit((text) => text.replace('false', 'true'));
    await expect(mediaStateIn(dir, one)()).rejects.toThrow('is not the one that signed it');
  });

  it('is refused once somebody took a version out of it', async () => {
    await writeMediaState(dir, both, { fingerprints: knownBoth, allowsPlain: false });
    await edit((text) => text.replace(/"1":"[0-9a-f]+",/, ''));
    await expect(mediaStateIn(dir, both)()).rejects.toThrow('is not the one that signed it');
  });

  it('is refused while a version it names is missing or another one', async () => {
    await writeMediaState(dir, both, { fingerprints: knownBoth, allowsPlain: false });
    await expect(mediaStateIn(dir, one)()).rejects.toThrow('the media key 2 is missing');
    const newest = mediaKeys(new Map([[2, second]]));
    await expect(mediaStateIn(dir, newest)()).rejects.toThrow('of the media keys, 1 is missing');
    const swapped = mediaKeys(
      new Map([
        [1, randomBytes(32)],
        [2, second],
      ]),
    );
    await expect(mediaStateIn(dir, swapped)()).rejects.toThrow('of the media keys, 1 is different');
  });

  it.each([
    '',
    'null',
    '[]',
    '{}',
    '{"allowsPlain":true,"signedBy":1,"mac":"00","fingerprints":{}}',
  ])('is refused when it holds %j', async (text) => {
    await writeFile(file(), text);
    await expect(mediaStateIn(dir, one)()).rejects.toThrow('it is not one that Kronaut wrote');
  });
});

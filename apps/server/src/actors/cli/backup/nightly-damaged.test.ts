import { randomBytes } from 'node:crypto';
import { readFile, rm, writeFile } from 'node:fs/promises';
import { mediaKeys } from '@kronaut/media';
import { TEST_SEALING } from '@kronaut/media/testing';
import { describe, expect, it } from 'vitest';
import { KEY, type Nights, nights, only } from '../testing/nights.ts';

const OTHER = `${'cd'.repeat(32)}.mp4`;
const VERSION_AT = 15;
const SALT_AT = 20;
const BYTES = randomBytes(500);
const NEWER = {
  ...TEST_SEALING,
  keys: mediaKeys(
    new Map([
      [1, Buffer.alloc(32, 'older')],
      [2, Buffer.alloc(32, 'newer')],
    ]),
  ),
};

async function flip(path: string, at: number): Promise<void> {
  const bytes = await readFile(path);
  bytes[at] = (bytes[at] ?? 0) ^ 4;
  await writeFile(path, bytes);
}

describe('a file with a new header under no newer key', () => {
  const COUNTED = { level: 40, files: 1, msg: expect.stringContaining('or are damaged') };
  const KEYS = { versions: [1, 2] };

  it.each([
    ['its salt is damaged', TEST_SEALING, ({ livePath }: Nights) => flip(livePath(KEY), SALT_AT)],
    [
      'it was uploaded again, or put back plain and encrypted',
      TEST_SEALING,
      ({ encryptAnew }: Nights) => encryptAnew(KEY, BYTES),
    ],
    [
      'it was put back under an older key',
      NEWER,
      ({ encryptAnew }: Nights) => encryptAnew(KEY, BYTES),
    ],
  ])('is counted, and its copy proves nothing, when %s', async (_name, before, change) => {
    const self = await nights();
    await self.encryptAnew(KEY, BYTES, before);
    const first = await self.night(0, undefined, KEYS);
    await change(self);
    const { copies } = await self.night(1, first.copies, KEYS);
    expect(self.logs).toMatchObject([COUNTED]);
    expect(only(copies).name).not.toBe(only(first.copies).name);
    expect(only(copies).doubtful).toBe(true);
  });

  it('is named when its older copy is gone', async () => {
    const { logs, pathOf, night, encryptAnew } = await nights();
    await encryptAnew(KEY, BYTES);
    const first = await night(0);
    await rm(pathOf(only(first.copies)));
    await encryptAnew(KEY, BYTES);
    await night(1, first.copies);
    const msg = expect.stringMatching(
      /put back, uploaded again or damaged .*is damaged or missing/,
    );
    expect(logs).toMatchObject([{ level: 40, key: KEY, msg }]);
  });
});

describe('a file under a key that the database doesn’t name', () => {
  const damagedVersion = async () => {
    const self = await nights();
    await self.encryptAnew(KEY, BYTES);
    const first = await self.night(0);
    await flip(self.livePath(KEY), VERSION_AT);
    return { self, first };
  };

  it('has a damaged header', async () => {
    const { self, first } = await damagedVersion();
    const { copies } = await self.night(1, first.copies);
    const msg = expect.stringContaining('has other bytes than at the last backup; older backups');
    expect(self.logs).toMatchObject([{ level: 50, key: KEY, msg }]);
    expect(only(copies).doubtful).toBe(true);
  });

  it('is no file that waits for more room', async () => {
    const { self, first } = await damagedVersion();
    const { copies, unsafe } = await self.night(1, first.copies, { room: 'for what can’t wait' });
    expect(self.logs).toMatchObject([{ level: 50, key: KEY }]);
    expect([...unsafe]).toEqual([]);
    expect(only(copies).doubtful).toBe(true);
  });
});

describe('a plain file in the place of an encrypted one', () => {
  it('is good when its row names it, also once it is encrypted', async () => {
    const { logs, store, night, encryptAnew } = await nights();
    await encryptAnew(KEY, BYTES);
    let { copies } = await night(0);
    await store(KEY, BYTES);
    ({ copies } = await night(1, copies));
    expect(only(copies).mediaSeal).toBeUndefined();
    expect(only(copies).doubtful).toBeUndefined();
    await encryptAnew(KEY, BYTES);
    ({ copies } = await night(2, copies));
    expect(only(copies).doubtful).toBeUndefined();
    const msg = expect.stringContaining('encrypted or put back');
    expect(logs).toMatchObject([
      { level: 30, files: 1, msg },
      { level: 30, files: 1, msg },
    ]);
  });

  it('is damaged when it holds something else', async () => {
    const { logs, store, night, encryptAnew } = await nights();
    await encryptAnew(KEY, BYTES);
    const first = await night(0);
    await store(KEY, randomBytes(500));
    const { copies } = await night(1, first.copies);
    expect(logs).toMatchObject([{ level: 50, key: KEY }]);
    expect(only(copies).doubtful).toBe(true);
  });
});

describe('a damaged file that can’t be read', () => {
  const MISSING = { level: 50, key: KEY, msg: expect.stringContaining('has no copy of it') };

  it.each(['unreadable', 'broken'] as const)(
    'doesn’t stop a backup that has no copy of it (%s)',
    async (how) => {
      const { [how]: bad, logs, damaged, night, encryptAnew } = await nights();
      await encryptAnew(KEY, BYTES);
      await encryptAnew(OTHER, BYTES);
      damaged.add(KEY);
      bad.add(KEY);
      const { copies, counts, unsafe } = await night(0);
      expect([...copies.keys()]).toEqual([OTHER]);
      expect(counts).toMatchObject({ files: 1, skipped: 1 });
      expect(unsafe.size).toBe(0);
      expect(logs).toMatchObject([MISSING]);
    },
  );

  it.each(['unreadable', 'broken'] as const)(
    'nor one whose older copy is gone, and a whole one is listed on (%s)',
    async (how) => {
      const { [how]: bad, logs, damaged, pathOf, night, encryptAnew } = await nights();
      await encryptAnew(KEY, BYTES);
      const first = await night(0);
      damaged.add(KEY);
      bad.add(KEY);
      expect((await night(1, first.copies)).copies).toEqual(first.copies);
      logs.length = 0;
      await rm(pathOf(only(first.copies)));
      const { copies, counts } = await night(2, first.copies);
      expect(copies.size).toBe(0);
      expect(counts.skipped).toBe(1);
      expect(logs).toMatchObject([MISSING]);
    },
  );

  it.each(['unreadable', 'broken'] as const)(
    'still stops it when nobody knows of the damage (%s)',
    async (how) => {
      const { [how]: bad, logs, night, encryptAnew } = await nights();
      await encryptAnew(KEY, BYTES);
      bad.add(KEY);
      await expect(night(0)).rejects.toThrow('EIO');
      const msg = 'cannot back up a stored media file';
      expect(logs).toMatchObject([{ level: 50, key: KEY, msg }]);
    },
  );
});

it('keeps nothing of the last list in memory for the end of a run', async () => {
  const { night, encryptAnew } = await nights();
  for (const key of [KEY, OTHER]) await encryptAnew(key, BYTES);
  const first = await night(0);
  const second = await night(1, first.copies);
  expect(second.copies).toEqual(first.copies);
  expect(second.left.size).toBe(0);
});

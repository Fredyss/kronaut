import { randomBytes } from 'node:crypto';
import { readFile, rm, utimes, writeFile } from 'node:fs/promises';
import { mediaKeys, sealMark } from '@kronaut/media';
import { TEST_SEALING } from '@kronaut/media/testing';
import { describe, expect, it } from 'vitest';
import { flipLastByte, KEY, type Last, type Nights, nights, only } from '../testing/nights.ts';

const OTHER = `${'cd'.repeat(32)}.mp4`;
const NEWER = {
  ...TEST_SEALING,
  keys: mediaKeys(new Map([[2, Buffer.alloc(32, 'newer')]])),
};
const WAITING = { room: 'for what can’t wait', versions: [1, 2] } as const;

describe('copies of encrypted media files', () => {
  it('copies files that were encrypted since the last backup once more, and says so once', async () => {
    const { logs, livePath, store, night, encryptAnew, content } = await nights();
    const [one, two] = [randomBytes(500), randomBytes(70_000)];
    await store(KEY, one);
    await store(OTHER, two);
    const first = await night(0);
    await encryptAnew(KEY, one);
    await encryptAnew(OTHER, two);
    const second = await night(1, first.copies);
    expect(await content(only(second.copies))).toEqual(await readFile(livePath(KEY)));
    expect(await content(only(first.copies))).toEqual(one);
    expect(logs).toMatchObject([
      { level: 30, files: 2, msg: expect.stringContaining('encrypted') },
    ]);
    expect((await night(2, second.copies)).copies).toEqual(second.copies);
    expect(logs).toHaveLength(1);
  });

  it('counts a file that moved to a new media key, but reports one whose bytes changed behind its header', async () => {
    const { logs, livePath, night, encryptAnew } = await nights();
    const plain = randomBytes(70_000);
    await encryptAnew(KEY, plain);
    await encryptAnew(OTHER, plain);
    const first = await night(0);
    await encryptAnew(KEY, plain, NEWER);
    const damaged = await readFile(livePath(OTHER));
    damaged[60_000] = (damaged[60_000] ?? 0) ^ 1;
    await writeFile(livePath(OTHER), damaged);
    await utimes(livePath(OTHER), new Date(), new Date(1_700_000_000_000));
    const second = await night(1, first.copies, { versions: [1, 2] });
    expect(logs).toMatchObject([
      { level: 50, key: OTHER, msg: expect.stringContaining('has other bytes') },
      { level: 30, files: 1, msg: expect.stringContaining('encrypted') },
    ]);
    logs.length = 0;
    await writeFile(livePath(KEY), (await readFile(livePath(KEY))).subarray(0, 40_000));
    await night(2, second.copies, { room: false });
    expect(logs).toMatchObject([{ level: 50, key: KEY }]);
  });

  it('keeps the older copy of an encrypted file while there is no room for a new one', async () => {
    const { logs, livePath, store, night, encryptAnew, content } = await nights();
    const bytes = randomBytes(500);
    await store(KEY, bytes);
    const first = await night(0);
    await encryptAnew(KEY, bytes);
    const full = await night(1, first.copies, { room: false });
    expect(full.copies).toEqual(first.copies);
    expect(full.counts).toEqual({ files: 1, bytes: 500, skipped: 0 });
    expect(full.unsafe.size).toBe(0);
    expect(logs).toMatchObject([{ level: 40, files: 1 }]);
    const later = await night(2, full.copies);
    expect(await content(only(later.copies))).toEqual(await readFile(livePath(KEY)));
  });

  it('copies an uploaded file at once when its older copy holds the damaged one', async () => {
    const { logs, livePath, store, night, encryptAnew, content } = await nights();
    const good = randomBytes(500);
    await store(KEY, randomBytes(500));
    const first = await night(0);
    await encryptAnew(KEY, good);
    const full = await night(1, first.copies, { room: false });
    expect(only(full.copies)).toEqual({ ...only(first.copies), recheck: true });
    expect(full.unsafe).toEqual(new Set([KEY]));
    expect(logs.map((log) => log.level)).toEqual([50]);
    const second = await night(2, full.copies, { room: 'for what can’t wait' });
    expect(await content(only(second.copies))).toEqual(await readFile(livePath(KEY)));
  });

  it('notes the header that is in the copy, also when the file is encrypted anew meanwhile', async () => {
    const { livePath, night, encryptAnew, content } = await nights();
    const bytes = randomBytes(500);
    await encryptAnew(KEY, bytes);
    const { copies } = await night(0, new Map(), { beforeCopying: () => encryptAnew(KEY, bytes) });
    expect(only(copies).mediaSeal).toBe(sealMark(await readFile(livePath(KEY))));
    expect(await content(only(copies))).toEqual(await readFile(livePath(KEY)));
  });

  it('makes the older copy of a waiting file anew as soon as it turns out damaged', async () => {
    const { logs, livePath, pathOf, store, night, encryptAnew, content } = await nights();
    const bytes = randomBytes(500);
    await store(KEY, bytes);
    let { copies } = await night(0);
    await encryptAnew(KEY, bytes);
    await flipLastByte(pathOf(only(copies)));
    for (let day = 1; day <= 7; day += 1) ({ copies } = await night(day, copies, WAITING));
    expect(await content(only(copies))).toEqual(await readFile(livePath(KEY)));
    expect(logs.filter(({ level }) => level === 50)).toEqual([]);
    expect(logs.filter(({ msg }) => msg.includes('can’t be made anew'))).toHaveLength(1);
  });

  it.each([
    [
      'whose bytes changed behind its header',
      async ({ livePath, night }: Nights, copies: Last) => {
        const live = await readFile(livePath(KEY));
        await writeFile(livePath(KEY), live.subarray(0, -1));
        return (await night(1, copies, WAITING)).copies;
      },
    ],
    [
      'whose row calls it damaged',
      async ({ damaged, night }: Nights, copies: Last) => {
        damaged.add(KEY);
        const marked = await night(1, copies, WAITING);
        damaged.clear();
        return marked.copies;
      },
    ],
  ])(
    'copies a file at once that was uploaded under a newer key after one %s',
    async (_name, spoil) => {
      const self = await nights();
      const { livePath, pathOf, night, encryptAnew, content } = self;
      const bytes = randomBytes(500);
      await encryptAnew(KEY, bytes);
      const spoiled = await spoil(self, (await night(0)).copies);
      expect(only(spoiled).doubtful).toBe(true);
      await rm(pathOf(only(spoiled)));
      const still = await night(2, spoiled, WAITING);
      expect(only(still.copies).doubtful).toBe(true);
      await encryptAnew(KEY, bytes, NEWER);
      const { copies } = await night(3, still.copies, WAITING);
      expect(await content(only(copies))).toEqual(await readFile(livePath(KEY)));
      expect(only(copies).doubtful).toBeUndefined();
    },
  );

  it.each([
    [
      'before the first backup of the encrypted one',
      async ({ store, night, encryptAnew }: Nights, bytes: Buffer) => {
        await store(KEY, bytes);
        const { copies } = await night(0);
        await encryptAnew(KEY, bytes);
        return copies;
      },
    ],
    [
      'while it waits for a copy under its newer key',
      async ({ night, encryptAnew }: Nights, bytes: Buffer) => {
        await encryptAnew(KEY, bytes);
        const { copies } = await night(0);
        await encryptAnew(KEY, bytes, NEWER);
        return (await night(1, copies, WAITING)).copies;
      },
    ],
  ])('keeps the good copy of a file that is damaged %s', async (_name, start) => {
    const self = await nights();
    const { logs, livePath, damaged, night, encryptAnew, content } = self;
    const bytes = randomBytes(500);
    const good = await start(self, bytes);
    const before = await content(only(good));
    await flipLastByte(livePath(KEY));
    damaged.add(KEY);
    let copies = good;
    for (const day of [2, 3, 4]) {
      logs.length = 0;
      const run = await night(day, copies, { versions: [1, 2] });
      copies = run.copies;
      expect(run.unsafe.size).toBe(0);
      expect(logs).toMatchObject([{ level: 50, key: KEY, msg: expect.stringContaining('older') }]);
    }
    expect(await content(only(copies))).toEqual(before);
    damaged.clear();
    await encryptAnew(KEY, bytes, NEWER);
    const repaired = await night(5, copies, { versions: [1, 2] });
    expect(await content(only(repaired.copies))).toEqual(await readFile(livePath(KEY)));
  });

  it('still takes a waiting copy for good after its file was marked by mistake', async () => {
    const { logs, damaged, night, encryptAnew } = await nights();
    const bytes = randomBytes(500);
    await encryptAnew(KEY, bytes);
    const first = await night(0);
    await encryptAnew(KEY, bytes, NEWER);
    damaged.add(KEY);
    const marked = await night(1, first.copies, WAITING);
    expect(marked.copies).toEqual(first.copies);
    damaged.clear();
    logs.length = 0;
    const next = await night(2, marked.copies, { ...WAITING, room: false });
    expect(next.copies).toEqual(first.copies);
    expect(next.unsafe.size).toBe(0);
    expect(logs).toMatchObject([{ level: 40, files: 1 }]);
  });

  it('takes the copy of a file that went bad in place for good, whatever its date says', async () => {
    const { logs, livePath, damaged, night, encryptAnew } = await nights();
    const bytes = randomBytes(500);
    await encryptAnew(KEY, bytes);
    await utimes(livePath(KEY), 1_000, 1_000);
    const first = await night(0);
    await flipLastByte(livePath(KEY));
    await utimes(livePath(KEY), 1_000, 1_000);
    damaged.add(KEY);
    const marked = await night(1, first.copies);
    expect(marked.copies).toEqual(first.copies);
    expect(logs).toMatchObject([{ level: 50, key: KEY, msg: expect.stringContaining('older') }]);
    damaged.clear();
    await encryptAnew(KEY, bytes, NEWER);
    const next = await night(2, marked.copies, { ...WAITING, room: false });
    expect(next.copies).toEqual(first.copies);
    expect(next.unsafe.size).toBe(0);
  });

  it('lists the copy of a damaged file that can’t even be read', async () => {
    const { logs, damaged, unreadable, night, encryptAnew } = await nights();
    await encryptAnew(KEY, randomBytes(500));
    const first = await night(0);
    damaged.add(KEY);
    unreadable.add(KEY);
    const next = await night(1, first.copies);
    expect(next.copies).toEqual(first.copies);
    expect(logs).toMatchObject([{ level: 50, key: KEY, msg: expect.stringContaining('older') }]);
  });

  it('reports a damaged file whose older copy is gone, and copies it as it is', async () => {
    const { logs, livePath, pathOf, damaged, night, store, encryptAnew, content } = await nights();
    await store(KEY, randomBytes(500));
    const { copies } = await night(0);
    await rm(pathOf(only(copies)));
    await encryptAnew(KEY, randomBytes(500));
    damaged.add(KEY);
    const next = await night(1, copies);
    expect(logs).toMatchObject([{ level: 50, key: KEY }]);
    expect(only(next.copies).doubtful).toBe(true);
    expect(await content(only(next.copies))).toEqual(await readFile(livePath(KEY)));
  });

  it('reads only the start of a file that waits for a copy under its newer key', async () => {
    const { bytesRead, night, encryptAnew } = await nights();
    const bytes = randomBytes(2_000_000);
    await encryptAnew(KEY, bytes);
    const { copies } = await night(0);
    await encryptAnew(KEY, bytes, NEWER);
    bytesRead();
    expect((await night(1, copies, WAITING)).copies).toEqual(copies);
    expect(bytesRead()).toBeLessThan(500_000);
  });

  it('doesn’t blame a stored file when the database can’t be asked about it', async () => {
    const { logs, night, encryptAnew } = await nights();
    await encryptAnew(KEY, randomBytes(500));
    await expect(night(0, new Map(), { isDatabaseGone: true })).rejects.toThrow('database gone');
    expect(logs).toEqual([]);
  });

  it('keeps a copy under an older media key only while that key is known', async () => {
    const { logs, livePath, night, encryptAnew, content } = await nights();
    const bytes = randomBytes(500);
    await encryptAnew(KEY, bytes);
    const first = await night(0);
    await encryptAnew(KEY, bytes, NEWER);
    const second = await night(1, first.copies, WAITING);
    expect(second.copies).toEqual(first.copies);
    expect(logs).toMatchObject([
      { level: 40, files: 1, msg: expect.stringContaining('need the older key') },
    ]);
    const third = await night(2, second.copies, { ...WAITING, versions: [2] });
    expect(await content(only(third.copies))).toEqual(await readFile(livePath(KEY)));
  });

  it('doesn’t take a broken copy for the older one of an encrypted file', async () => {
    const { logs, pathOf, store, night, encryptAnew } = await nights();
    const bytes = randomBytes(500);
    await store(KEY, bytes);
    const first = await night(0);
    await encryptAnew(KEY, bytes);
    await rm(pathOf(only(first.copies)));
    await night(1, first.copies, { room: false });
    expect(logs.map((log) => log.level)).toEqual([50]);
  });

  it('still reads the older copy of an encrypted file once a week while there is no room', async () => {
    const { logs, pathOf, store, night, encryptAnew } = await nights();
    const bytes = randomBytes(500);
    await store(KEY, bytes);
    let { copies } = await night(0);
    await encryptAnew(KEY, bytes);
    await flipLastByte(pathOf(only(copies)));
    for (let day = 1; day <= 7; day += 1) ({ copies } = await night(day, copies, { room: false }));
    expect(logs.filter((log) => log.level === 50).length).toBeGreaterThan(0);
    expect(only(copies).recheck).toBe(true);
  });
});

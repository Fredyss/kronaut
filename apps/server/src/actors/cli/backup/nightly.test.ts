import { randomBytes, randomUUID } from 'node:crypto';
import {
  lstat,
  mkdir,
  readFile,
  rename,
  rm,
  stat,
  symlink,
  utimes,
  writeFile,
} from 'node:fs/promises';
import { join } from 'node:path';
import { generateIdentity, identityToRecipient } from 'age-encryption';
import { pino } from 'pino';
import { describe, expect, it, onTestFinished, vi } from 'vitest';
import { flipLastByte, KEY, type Last, nights, only } from '../testing/nights.ts';
import { opens, removeCopiesExcept } from './media-copies.ts';

vi.mock('node:fs/promises', async (original) => {
  const real = await original<typeof import('node:fs/promises')>();
  return { ...real, lstat: vi.fn(real.lstat), rename: vi.fn(real.rename) };
});

const silent = pino({ level: 'silent' });
const OTHER = `${'cd'.repeat(32)}.mp4`;

async function refuseToLook(at: (path: string) => boolean): Promise<void> {
  const real = await vi.importActual<typeof import('node:fs/promises')>('node:fs/promises');
  vi.mocked(lstat).mockImplementation((async (path: string) => {
    if (at(path)) throw Object.assign(new Error('EIO'), { code: 'EIO' });
    return await real.lstat(path);
  }) as typeof lstat);
  onTestFinished(() => void vi.mocked(lstat).mockImplementation(real.lstat));
}

describe('media copies', () => {
  it('copies each file once, encrypted, and leaves the copy alone while the file stays the same', async () => {
    const { logs, pathOf, store, night, content, allCopies } = await nights();
    const bytes = randomBytes(200_000);
    await store(KEY, bytes);
    await store(OTHER, randomBytes(10));
    const first = await night(0);
    expect(first.counts).toEqual({ files: 2, bytes: 200_010, skipped: 0 });
    const before = await stat(pathOf(only(first.copies)));
    expect(before.mode & 0o777).toBe(0o600);
    expect((await readFile(pathOf(only(first.copies)))).includes(bytes.subarray(0, 32))).toBe(
      false,
    );

    let last: Last = first.copies;
    for (let day = 1; day <= 7; day += 1) {
      const next = await night(day, last);
      expect(next.copies).toEqual(first.copies);
      last = next.copies;
    }
    expect((await stat(pathOf(only(last)))).ino).toBe(before.ino);
    expect(await allCopies()).toHaveLength(2);
    expect(await content(only(last))).toEqual(bytes);
    expect(logs).toEqual([]);
  });

  it('keeps the copy when only the date of the file changed, as after a restore', async () => {
    const { livePath, pathOf, store, night } = await nights();
    await store(KEY, randomBytes(5_000));
    const first = await night(0);
    const before = await stat(pathOf(only(first.copies)));
    await utimes(livePath(KEY), new Date(), new Date(1_700_000_000_000));
    const { copies } = await night(1, first.copies);
    expect(only(copies)).toEqual({ ...only(first.copies), mtimeMs: 1_700_000_000_000 });
    expect((await stat(pathOf(only(copies)))).ino).toBe(before.ino);
  });

  it('makes a second copy when the bytes changed, and keeps the first', async () => {
    const { logs, livePath, store, night, content } = await nights();
    const [old, changed] = [randomBytes(500), randomBytes(500)];
    await store(KEY, old);
    const first = await night(0);
    await store(KEY, changed);
    await utimes(livePath(KEY), new Date(), new Date(1_700_000_000_000));
    const second = await night(1, first.copies);
    expect(await content(only(first.copies))).toEqual(old);
    expect(await content(only(second.copies))).toEqual(changed);
    expect(logs.map((log) => log.level)).toEqual([50]);

    await store(KEY, old);
    const third = await night(2, second.copies);
    expect(only(third.copies).name).toBe(only(first.copies).name);
    expect([...third.replaced.keys()]).toEqual([only(first.copies).name]);
    expect(logs.map((log) => log.level)).toEqual([50, 30]);
  });

  it('replaces a copy that is gone or has another size at once, for the older backups too', async () => {
    const { identity, logs, pathOf, store, night, sourceFor, content } = await nights();
    const bytes = randomBytes(500);
    await store(KEY, bytes);
    const { copies } = await night(0);
    const path = pathOf(only(copies));
    for (const damage of [() => rm(path), () => writeFile(path, 'short')]) {
      await damage();
      expect(await opens(sourceFor(identity), only(copies))).toBe(false);
      await night(1, copies);
      expect(await content(only(copies))).toEqual(bytes);
    }
    expect(logs.map((log) => log.level)).toEqual([40, 40]);
  });

  it('finds changed bytes in a copy of the same size within a week', async () => {
    const { identity, logs, pathOf, store, night, sourceFor, content } = await nights();
    const bytes = randomBytes(500);
    await store(KEY, bytes);
    let { copies } = await night(0);
    const path = pathOf(only(copies));
    await flipLastByte(path);
    expect(await opens(sourceFor(identity), only(copies))).toBe(false);
    for (let day = 1; day <= 7; day += 1) ({ copies } = await night(day, copies));
    expect(await content(only(copies))).toEqual(bytes);
    expect(logs).toHaveLength(1);
  });

  it.each([
    ['a week ago', 0],
    ['in the future, by a wrong clock', 900],
  ])('reads every copy when the last run was %s', async (_when, lastRunDay) => {
    const { identity, logs, pathOf, store, night, sourceFor } = await nights();
    for (const key of Array.from({ length: 12 }, (_, i) => `${i.toString(16).repeat(64)}.jpg`)) {
      await store(key, randomBytes(100));
    }
    const { copies } = await night(0);
    for (const copy of copies.values()) await flipLastByte(pathOf(copy));
    await night(7, copies, { lastRunDay });
    expect(logs).toHaveLength(12);
    for (const copy of copies.values()) expect(await opens(sourceFor(identity), copy)).toBe(true);
  });

  it('keeps the entry of the last list when there is no room to copy a file anew', async () => {
    const { logs, pathOf, store, night, content } = await nights();
    const bytes = randomBytes(500);
    await store(KEY, bytes);
    const { copies } = await night(0);
    await store(OTHER, randomBytes(10));
    await rm(pathOf(only(copies)));
    const full = await night(1, copies, { room: false });
    expect(full.copies).toEqual(new Map([[KEY, { ...only(copies), recheck: true }]]));
    expect(full.counts).toEqual({ files: 1, bytes: 500, skipped: 1 });
    expect(full.unsafe).toEqual(new Set([KEY, OTHER]));
    expect(logs.map((log) => log.level)).toEqual([50, 50]);
    await night(2, full.copies);
    expect(await content(only(copies))).toEqual(bytes);
  });

  it('tries a damaged copy again every night until there is room, then reads it once more', async () => {
    const { identity, logs, pathOf, store, night, sourceFor } = await nights();
    await store(KEY, randomBytes(500));
    let { copies } = await night(0);
    await flipLastByte(pathOf(only(copies)));
    ({ copies } = await night(7, copies, { room: false, lastRunDay: 0 }));
    ({ copies } = await night(8, copies, { room: false }));
    expect(logs.map((log) => log.level)).toEqual([50, 50]);
    ({ copies } = await night(9, copies));
    expect(await opens(sourceFor(identity), only(copies))).toBe(true);
    expect(only(copies).recheck).toBe(true);
    ({ copies } = await night(10, copies));
    expect(only(copies).recheck).toBeUndefined();
    expect(logs.map((log) => log.level)).toEqual([50, 50, 40]);
  });

  it('goes on when a damaged copy cannot be replaced, and repairs it once it can', async () => {
    const { identity, logs, pathOf, store, night, sourceFor } = await nights();
    await store(KEY, randomBytes(500));
    const first = await night(0);
    const path = pathOf(only(first.copies));
    await rm(path);
    await mkdir(join(path, 'in the way'), { recursive: true });
    const second = await night(1, first.copies);
    expect(logs).toMatchObject([
      { level: 50, key: KEY, msg: 'cannot put a media copy in its place' },
    ]);
    expect(second.unsafe).toEqual(new Set([KEY]));
    await rm(path, { recursive: true });
    const third = await night(2, second.copies);
    expect(third.unsafe.size).toBe(0);
    expect(await opens(sourceFor(identity), only(third.copies))).toBe(true);
    expect(logs.map((log) => log.level)).toEqual([50, 40]);
  });

  it('names the stored file that cannot be read', async () => {
    const { logs, livePath, night } = await nights();
    await mkdir(livePath(KEY), { recursive: true });
    await expect(night(0)).rejects.toThrow();
    expect(logs).toMatchObject([{ key: KEY, msg: 'cannot back up a stored media file' }]);
  });

  it('repairs a copy the next night when the run ended before the new one got into place', async () => {
    const { identity, pathOf, store, night, sourceFor } = await nights();
    await store(KEY, randomBytes(500));
    const { copies } = await night(0);
    await flipLastByte(pathOf(only(copies)));
    const killed = await night(7, copies, { lastRunDay: 0, publish: false });
    expect(await opens(sourceFor(identity), only(killed.copies))).toBe(false);
    await night(8, killed.copies);
    expect(await opens(sourceFor(identity), only(killed.copies))).toBe(true);
  });

  it('says so when the damaged copy can’t be made anew, because the stored file changed unnoticed', async () => {
    const { logs, livePath, pathOf, store, night } = await nights();
    await store(KEY, randomBytes(500));
    const { copies } = await night(0);
    const { mtime } = await stat(livePath(KEY));
    await writeFile(livePath(KEY), randomBytes(500));
    await utimes(livePath(KEY), mtime, mtime);
    const last = new Map([[KEY, { ...only(copies), mtimeMs: mtime.getTime() }]]);
    await rm(pathOf(only(copies)));
    await night(1, last);
    expect(logs.map((log) => log.level)).toEqual([50]);
    expect(logs[0]?.msg).toContain('can’t be made anew');
  });

  it('gives a new backup key copies of its own', async () => {
    const { store, night, sourceFor, content } = await nights();
    const bytes = randomBytes(500);
    await store(KEY, bytes);
    const first = await night(0);
    const newIdentity = await generateIdentity();
    const newRecipient = await identityToRecipient(newIdentity);
    const second = await night(1, new Map(), { to: newRecipient });
    expect(await opens(sourceFor(newIdentity, newRecipient), only(second.copies))).toBe(true);
    expect(await content(only(first.copies))).toEqual(bytes);
  });

  it('never opens a copy that holds another file, or one behind a link', async () => {
    const { identity, pathOf, store, night, sourceFor } = await nights();
    await store(KEY, randomBytes(500));
    await store(OTHER, randomBytes(500));
    const { copies } = await night(0);
    const [one, two] = [only(copies), only(copies, OTHER)];
    await writeFile(pathOf(one), await readFile(pathOf(two)));
    expect(await opens(sourceFor(identity), one)).toBe(false);
    await rm(pathOf(one));
    await symlink(pathOf(two), pathOf(one));
    expect(await opens(sourceFor(identity), one)).toBe(false);
  });

  it('fails when the disk cannot say whether a copy is there that the last list does not name', async () => {
    const { store, night } = await nights();
    await store(KEY, randomBytes(500));
    await refuseToLook((path) => path.includes('media-copies'));
    await expect(night(0)).rejects.toThrow('EIO');
  });

  it('goes on when the disk reports a failure for a new copy that has its name', async () => {
    const { store, night } = await nights();
    await store(KEY, randomBytes(500));
    const real = await vi.importActual<typeof import('node:fs/promises')>('node:fs/promises');
    vi.mocked(rename).mockImplementationOnce(async (from, to) => {
      await real.rename(from, to);
      throw Object.assign(new Error('EIO'), { code: 'EIO' });
    });
    expect((await night(0)).copies.size).toBe(1);
  });

  it('goes on when the disk cannot say whether a copy of the last list is there', async () => {
    const { pathOf, store, night } = await nights();
    await store(KEY, randomBytes(500));
    const first = await night(0);
    const path = pathOf(only(first.copies));
    await writeFile(path, 'damaged');
    await refuseToLook((asked) => asked === path);
    const { copies } = await night(1, first.copies);
    expect(only(copies)).toMatchObject({ name: only(first.copies).name, recheck: true });
  });

  it('stops the clean-up when the lock is lost', async () => {
    const { backupDir, store, night, allCopies } = await nights();
    await store(KEY, randomBytes(500));
    await night(0);
    const lost = () => Promise.reject(new Error('lost'));
    await expect(removeCopiesExcept(backupDir, new Set(), lost, silent)).rejects.toThrow('lost');
    expect(await allCopies()).toHaveLength(1);
  });

  it('removes only copies nobody needs, and nothing it doesn’t know', async () => {
    const { work, backupDir, store, night, allCopies } = await nights();
    await store(KEY, randomBytes(500));
    await store(OTHER, randomBytes(500));
    const { copies } = await night(0);
    const notes = join(backupDir, 'media-copies', only(copies).name.slice(0, 2), 'notes.txt');
    await writeFile(notes, 'mine');
    const folders = [...copies.values()].map(({ name }) => name.slice(0, 2));
    const file = ['00', '01', '02'].find((name) => !folders.includes(name)) ?? '';
    await writeFile(join(backupDir, 'media-copies', file), 'no folder, and the first in the list');
    expect(
      await removeCopiesExcept(
        backupDir,
        new Set([only(copies, OTHER).name]),
        async () => {},
        silent,
      ),
    ).toBe(1);
    expect((await allCopies()).sort()).toEqual(
      [file, `${only(copies, OTHER).name}.age`, 'notes.txt'].sort(),
    );
    expect(
      await removeCopiesExcept(join(work, randomUUID()), new Set(), async () => {}, silent),
    ).toBe(0);
  });
});

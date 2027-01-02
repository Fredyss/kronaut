import { randomBytes, randomUUID } from 'node:crypto';
import {
  lstat,
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  rename,
  rm,
  stat,
  symlink,
  utimes,
  writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createLocalStore } from '@kronaut/media';
import { Decrypter, generateIdentity, identityToRecipient } from 'age-encryption';
import { pino } from 'pino';
import { Temporal } from 'temporal-polyfill';
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import type { MediaCounts } from './manifest.ts';
import { openCopy, opens, removeCopiesExcept, stageCopies } from './media-copies.ts';
import type { MediaCopy } from './media-list.ts';
import { copyChangedMedia } from './nightly.ts';
import { backupEncrypter } from './seal.ts';

vi.mock('node:fs/promises', async (original) => {
  const real = await original<typeof import('node:fs/promises')>();
  return { ...real, lstat: vi.fn(real.lstat), rename: vi.fn(real.rename) };
});

const silent = pino({ level: 'silent' });
const START = Temporal.Instant.from('2026-10-20T03:30:00Z');
const KEY = `${'ab'.repeat(32)}.jpg`;
const OTHER = `${'cd'.repeat(32)}.mp4`;

let work: string;
let backupDir: string;
let mediaDir: string;
let identity: string;
let recipient: string;
let logs: { level: number; msg: string }[];

beforeEach(async () => {
  work = await mkdtemp(join(tmpdir(), 'kronaut-nightly-'));
  backupDir = join(work, 'backups');
  mediaDir = join(work, 'media');
  await mkdir(backupDir);
  identity = await generateIdentity();
  recipient = await identityToRecipient(identity);
  logs = [];
});

afterEach(async () => {
  await rm(work, { recursive: true, force: true });
});

const livePath = (key: string) => join(mediaDir, key.slice(0, 2), key);
const pathOf = (copy: MediaCopy) =>
  join(backupDir, 'media-copies', copy.name.slice(0, 2), `${copy.name}.age`);

async function flipLastByte(path: string): Promise<void> {
  const sealed = await readFile(path);
  sealed[sealed.length - 1] = (sealed.at(-1) ?? 0) ^ 1;
  await writeFile(path, sealed);
}

async function store(key: string, bytes: Buffer): Promise<void> {
  await rm(livePath(key), { force: true });
  await createLocalStore(mediaDir).putUnchecked(key, bytes);
}

type Last = ReadonlyMap<string, MediaCopy>;

interface Night {
  readonly to?: string;
  readonly room?: boolean;
  readonly lastRunDay?: number;
  readonly publish?: boolean;
}

async function night(day: number, last: Last = new Map(), options: Night = {}) {
  const { to = recipient, room = true, lastRunDay = day - 1, publish = true } = options;
  const counts: MediaCounts = { files: 0, bytes: 0, skipped: 0 };
  const copies = new Map<string, MediaCopy>();
  const logger = pino({ base: null }, { write: (line: string) => logs.push(JSON.parse(line)) });
  const staging = await stageCopies(backupDir, logger);
  const run = {
    stagingDir: staging.dir,
    ...{ backupDir, mediaDir, last, recipient: to, encrypter: backupEncrypter(to) },
    store: createLocalStore(mediaDir),
    hasRoom: async () => room,
    replaced: new Map(),
    unsafe: new Set<string>(),
    now: START.add({ hours: 24 * day }),
    lastRun: START.add({ hours: 24 * lastRunDay }),
    logger,
  };
  for await (const copy of copyChangedMedia(run, counts)) copies.set(copy.key, copy);
  if (publish) {
    const from = join(work, randomUUID());
    await writeFile(from, 'list');
    const failed = await staging.publish({ from, to: `${from}.media` }, run.replaced);
    for (const key of failed) run.unsafe.add(key);
  }
  await staging.discard();
  return { copies, counts, replaced: run.replaced, unsafe: run.unsafe };
}

function only(copies: Last, key = KEY): MediaCopy {
  const copy = copies.get(key);
  if (copy === undefined) throw new Error('no copy');
  return copy;
}

function sourceFor(own: string, to = recipient) {
  const decrypter = new Decrypter();
  decrypter.addIdentity(own);
  return { backupDir, recipient: to, decrypter };
}

async function content(copy: MediaCopy): Promise<Buffer> {
  const chunks: Uint8Array[] = [];
  for await (const chunk of openCopy(sourceFor(identity), copy)) chunks.push(chunk);
  return Buffer.concat(chunks);
}

async function allCopies(): Promise<string[]> {
  const entries = await readdir(join(backupDir, 'media-copies'), {
    recursive: true,
    withFileTypes: true,
  });
  return entries.filter((entry) => entry.isFile()).map((entry) => entry.name);
}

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
    await store(KEY, randomBytes(5_000));
    const first = await night(0);
    const before = await stat(pathOf(only(first.copies)));
    await utimes(livePath(KEY), new Date(), new Date(1_700_000_000_000));
    const { copies } = await night(1, first.copies);
    expect(only(copies)).toEqual({ ...only(first.copies), mtimeMs: 1_700_000_000_000 });
    expect((await stat(pathOf(only(copies)))).ino).toBe(before.ino);
  });

  it('makes a second copy when the bytes changed, and keeps the first', async () => {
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
    await mkdir(livePath(KEY), { recursive: true });
    await expect(night(0)).rejects.toThrow();
    expect(logs).toMatchObject([{ key: KEY, msg: 'cannot back up a stored media file' }]);
  });

  it('repairs a copy the next night when the run ended before the new one got into place', async () => {
    await store(KEY, randomBytes(500));
    const { copies } = await night(0);
    await flipLastByte(pathOf(only(copies)));
    const killed = await night(7, copies, { lastRunDay: 0, publish: false });
    expect(await opens(sourceFor(identity), only(killed.copies))).toBe(false);
    await night(8, killed.copies);
    expect(await opens(sourceFor(identity), only(killed.copies))).toBe(true);
  });

  it('says so when the damaged copy can’t be made anew, because the stored file changed unnoticed', async () => {
    await store(KEY, randomBytes(500));
    const { copies } = await night(0);
    const { mtime } = await stat(livePath(KEY));
    await writeFile(livePath(KEY), randomBytes(500));
    await utimes(livePath(KEY), mtime, mtime);
    const last = new Map([[KEY, { ...only(copies), mtimeMs: mtime.getTime() }]]);
    await rm(pathOf(only(copies)));
    await night(1, last);
    expect(logs.map((log) => log.level)).toEqual([50]);
  });

  it('gives a new backup key copies of its own', async () => {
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
    await store(KEY, randomBytes(500));
    await refuseToLook((path) => path.includes('media-copies'));
    await expect(night(0)).rejects.toThrow('EIO');
  });

  it('goes on when the disk reports a failure for a new copy that has its name', async () => {
    await store(KEY, randomBytes(500));
    const real = await vi.importActual<typeof import('node:fs/promises')>('node:fs/promises');
    vi.mocked(rename).mockImplementationOnce(async (from, to) => {
      await real.rename(from, to);
      throw Object.assign(new Error('EIO'), { code: 'EIO' });
    });
    expect((await night(0)).copies.size).toBe(1);
  });

  it('goes on when the disk cannot say whether a copy of the last list is there', async () => {
    await store(KEY, randomBytes(500));
    const first = await night(0);
    const path = pathOf(only(first.copies));
    await writeFile(path, 'damaged');
    await refuseToLook((asked) => asked === path);
    const { copies } = await night(1, first.copies);
    expect(only(copies)).toMatchObject({ name: only(first.copies).name, recheck: true });
  });

  it('stops the clean-up when the lock is lost', async () => {
    await store(KEY, randomBytes(500));
    await night(0);
    const lost = () => Promise.reject(new Error('lost'));
    await expect(removeCopiesExcept(backupDir, new Set(), lost, silent)).rejects.toThrow('lost');
    expect(await allCopies()).toHaveLength(1);
  });

  it('removes only copies nobody needs, and nothing it doesn’t know', async () => {
    await store(KEY, randomBytes(500));
    await store(OTHER, randomBytes(500));
    const { copies } = await night(0);
    const notes = join(backupDir, 'media-copies', only(copies).name.slice(0, 2), 'notes.txt');
    await writeFile(notes, 'mine');
    // Two characters like the folders of copies, but never one of them: their names come from random bytes.
    await writeFile(join(backupDir, 'media-copies', '--'), 'no folder, and the first in the list');
    expect(
      await removeCopiesExcept(
        backupDir,
        new Set([only(copies, OTHER).name]),
        async () => {},
        silent,
      ),
    ).toBe(1);
    expect((await allCopies()).sort()).toEqual(
      ['--', `${only(copies, OTHER).name}.age`, 'notes.txt'].sort(),
    );
    expect(
      await removeCopiesExcept(join(work, randomUUID()), new Set(), async () => {}, silent),
    ).toBe(0);
  });
});

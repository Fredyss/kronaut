import { execFileSync } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
import {
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  rename,
  rm,
  stat,
  symlink,
  truncate,
  writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buffer } from 'node:stream/consumers';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { assertRoom, isDiskFull, NoRoomError } from './disk-room.ts';
import { createLocalStore, type MediaStore } from './local-store.ts';
import { PlainFileError } from './object-file.ts';
import { mediaKeys } from './sealed/keys.ts';
import { kindOf, readHeader } from './sealed/layout.ts';
import { SealedFileError } from './sealed/part.ts';
import { storageKey } from './storage-key.ts';
import { storedFilesIn } from './stored-files.ts';

const BYTES = randomBytes(150_000);
const SHA256 = createHash('sha256').update(BYTES).digest();
const KEY = storageKey('6f1c1f0e-3f0b-4a53-9f43-7d1f0c1f7a11', SHA256);
const FIRST = randomBytes(32);
const SECOND = randomBytes(32);

let root: string;
let refused: boolean;
let before: MediaStore;
let store: MediaStore;

const allowsPlain = async () => !refused;

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'kronaut-stored-object-'));
  refused = false;
  before = createLocalStore(root, { keys: mediaKeys(new Map([[1, FIRST]])), allowsPlain });
  const keys = new Map([
    [1, FIRST],
    [2, SECOND],
  ]);
  store = createLocalStore(root, { keys: mediaKeys(keys), allowsPlain });
});

afterEach(() => rm(root, { recursive: true, force: true }));

const pathOf = () => join(root, KEY.slice(0, 2), KEY);
const putPlain = (bytes: Uint8Array = BYTES) => storedFilesIn(root).putUnchecked(KEY, bytes);
const putOlder = () => before.put(KEY, BYTES, SHA256);

async function versionThere(): Promise<number | 'plain'> {
  const start = await readFile(pathOf());
  return kindOf(start) === 'sealed' ? readHeader(start).version : 'plain';
}

async function expectRead(): Promise<void> {
  const opened = await store.open(KEY);
  if (opened === null) throw new Error('the file is not there');
  expect(await buffer(opened.stream)).toEqual(BYTES);
  expect(await readdir(join(root, '.tmp'))).toEqual([]);
}

describe('a file is encrypted anew', () => {
  it.each([
    ['plain', putPlain],
    ['under an older key', putOlder],
  ])('when it is %s', async (_name, put) => {
    await put();
    expect(await store.renew(KEY, SHA256)).toEqual({ state: 'good', renewed: true });
    expect(await versionThere()).toBe(2);
    await expectRead();
  });

  it('but is only opened when it has the newest key', async () => {
    await store.put(KEY, BYTES, SHA256);
    const { ino } = await stat(pathOf());
    expect(await store.renew(KEY, SHA256)).toEqual({ state: 'good', renewed: false });
    expect((await stat(pathOf())).ino).toBe(ino);
    await truncate(pathOf(), 100_000);
    expect(await store.renew(KEY, SHA256)).toEqual({ state: 'damaged' });
  });

  it('but not when it has other bytes than its row names', async () => {
    const other = randomBytes(100);
    await putPlain(other);
    expect(await store.renew(KEY, SHA256)).toEqual({ state: 'damaged' });
    expect(await readFile(pathOf())).toEqual(other);
    expect(await readdir(join(root, '.tmp'))).toEqual([]);
  });

  it('but not when a part of the older one is changed', async () => {
    await putOlder();
    const sealed = await readFile(pathOf());
    sealed.writeUInt8(sealed.readUInt8(70_000) ^ 1, 70_000);
    await writeFile(pathOf(), sealed);
    expect(await store.renew(KEY, SHA256)).toEqual({ state: 'damaged' });
    expect(await readFile(pathOf())).toEqual(sealed);
  });

  it('but not when it is away', async () => {
    expect(await store.renew(KEY, SHA256)).toMatchObject({ state: 'away' });
  });

  it('but not when whoever was asked says no', async () => {
    await putPlain();
    const renewed = await store.renew(KEY, SHA256, { place: async () => false });
    expect(renewed).toEqual({ state: 'left' });
    expect(await versionThere()).toBe('plain');
    await expectRead();
  });

  it('and never comes back after it was removed meanwhile', async () => {
    await putPlain();
    const place = async (replace: () => Promise<boolean>) => {
      await store.delete(KEY);
      return await replace();
    };
    expect(await store.renew(KEY, SHA256, { place })).toEqual({ state: 'left' });
    expect(await store.has(KEY)).toBe(false);
  });

  it('and stays as it was when the time is over', async () => {
    await putPlain();
    const signal = AbortSignal.abort(new Error('stopped'));
    await expect(store.renew(KEY, SHA256, { signal })).rejects.toThrow('stopped');
    expect(await versionThere()).toBe('plain');
    await expectRead();
  });

  it('but not when the new file doesn’t open again', async () => {
    await putPlain();
    const keys = mediaKeys(new Map([[2, SECOND]]));
    const wrong = { ...keys, of: async () => FIRST };
    const broken = createLocalStore(root, { keys: wrong, allowsPlain });
    await expect(broken.renew(KEY, SHA256)).rejects.toThrow('was not written well');
    expect(await versionThere()).toBe('plain');
    await expectRead();
  });

  it('by an upload that puts a good one there again', async () => {
    for (const put of [putPlain, putOlder]) {
      await put();
      await store.put(KEY, BYTES, SHA256);
      expect(await versionThere()).toBe(2);
      await store.delete(KEY);
    }
  });
});

describe('a plain file that nobody is given any more', () => {
  it('is still found good, and is given again once it is encrypted', async () => {
    await putPlain();
    refused = true;
    await expect(store.open(KEY)).rejects.toThrow(PlainFileError);
    expect(await store.check(KEY, SHA256)).toEqual({ state: 'good', form: 'plain' });
    await store.renew(KEY, SHA256);
    expect(await store.check(KEY, SHA256)).toEqual({ state: 'good', form: 'newest' });
    await expectRead();
  });
});

describe('a server that is still on an older key', () => {
  beforeEach(() => {
    const keys = { newest: { version: 1, key: FIRST }, all: () => new Map([[1, FIRST]]) };
    const of = async (version: number) => (version === 2 ? SECOND : FIRST);
    before = createLocalStore(root, { keys: { ...keys, of }, allowsPlain });
  });

  it('leaves the files under the newer one as they are', async () => {
    await store.put(KEY, BYTES, SHA256);
    expect(await before.check(KEY, SHA256)).toEqual({ state: 'good', form: 'newest' });
    expect(await before.renew(KEY, SHA256)).toEqual({ state: 'good', renewed: false });
    await before.put(KEY, BYTES, SHA256);
    expect(await versionThere()).toBe(2);
  });

  it('is told apart by the one on the newer key', async () => {
    await putOlder();
    expect(await store.check(KEY, SHA256)).toEqual({ state: 'good', form: 'older' });
  });
});

describe('the first bytes of a file', () => {
  it.each([
    ['plain', putPlain, 'plain'],
    ['under an older key', putOlder, 'older'],
    ['under the newest key', () => store.put(KEY, BYTES, SHA256), 'newest'],
    ['plain with other bytes', () => putPlain(randomBytes(20)), 'plain'],
    ['empty', () => putPlain(Buffer.alloc(0)), null],
    ['not there', async () => undefined, null],
  ] as const)('say that it is %s', async (_name, put, form) => {
    await put();
    expect(await store.formAt(KEY)).toBe(form);
  });

  it('say nothing when they are cut off, and nothing about what is no file', async () => {
    await putOlder();
    await truncate(pathOf(), 20);
    expect(await store.formAt(KEY)).toBeNull();
    await rm(pathOf());
    await mkdir(pathOf());
    expect(await store.formAt(KEY)).toBeNull();
  });

  it('are not read through a link, and a pipe keeps nobody waiting', async () => {
    await putPlain(BYTES);
    await rename(pathOf(), `${pathOf()}.kept`);
    await symlink(`${pathOf()}.kept`, pathOf());
    expect(await store.formAt(KEY)).toBeNull();
    await rm(pathOf());
    execFileSync('mkfifo', [pathOf()]);
    expect(await store.formAt(KEY)).toBeNull();
  });
});

describe('a file whose start is damaged', () => {
  it.each([
    ['cut off after its mark', (sealed: Buffer) => sealed.subarray(0, 20)],
    ['of another format', (sealed: Buffer) => sealed.fill(0xff, 8, 12)],
  ])('is damaged and not away: %s', async (_name, damage) => {
    await store.put(KEY, BYTES, SHA256);
    await writeFile(pathOf(), damage(await readFile(pathOf())));
    expect(await store.check(KEY, SHA256)).toEqual({ state: 'damaged' });
    await expect(store.open(KEY)).rejects.toThrow(SealedFileError);
  });
});

it('one changed byte makes a file damaged', async () => {
  await store.put(KEY, BYTES, SHA256);
  const sealed = await readFile(pathOf());
  sealed.writeUInt8(sealed.readUInt8(70_000) ^ 1, 70_000);
  await writeFile(pathOf(), sealed);
  expect(await store.check(KEY, SHA256)).toEqual({ state: 'damaged' });
});

describe('the room for a temporary file', () => {
  it('has to be there for the whole file before it is encrypted anew', async () => {
    await putPlain(randomBytes(10));
    await truncate(pathOf(), 2 ** 43);
    await expect(store.renew(KEY, SHA256)).rejects.toThrow(NoRoomError);
    expect(await readdir(join(root, '.tmp'))).toEqual([]);
  });

  it('is asked for before it is written', async () => {
    await assertRoom(root, 1);
    const refusal = await assertRoom(root, Number.MAX_SAFE_INTEGER).catch((err: unknown) => err);
    expect(isDiskFull(refusal)).toBe(true);
  });
});

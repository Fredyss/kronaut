import {
  link,
  lstat,
  mkdir,
  mkdtemp,
  open,
  readdir,
  rename,
  rm,
  stat,
  symlink,
  writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import { type StoredFiles, storedFilesIn } from '@kronaut/media';
import { Decrypter, Encrypter, generateIdentity, identityToRecipient } from 'age-encryption';
import { pino } from 'pino';
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import { copyMedia, hasCopy, opens, sealOf, stageCopies } from './media-copies.ts';
import { backupEncrypter } from './seal.ts';

vi.mock('node:fs/promises', async (original) => {
  const real = await original<typeof import('node:fs/promises')>();
  return {
    ...real,
    link: vi.fn(real.link),
    lstat: vi.fn(real.lstat),
    mkdir: vi.fn(real.mkdir),
    open: vi.fn(real.open),
    stat: vi.fn(real.stat),
    rename: vi.fn(real.rename),
  };
});

const failure = () => Object.assign(new Error('EIO'), { code: 'EIO' });

const FIRST = 'a'.repeat(64);
const SECOND = 'b'.repeat(64);
const ARCHIVE = 'kronaut-20261026T040000Z.age';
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
    await staging.undo(join(dir, ARCHIVE), async () => {});
    await staging.discard();
    expect(await files()).toEqual(['bb', 'list']);
  });

  it('never takes back a copy that took the place of another, as older backups list it', async () => {
    const staging = await failAtTheSecond(new Map([[FIRST, { key: 'a', damaged: false }]]));
    await staging.undo(join(dir, ARCHIVE), async () => {});
    await staging.discard();
    expect(await files()).toEqual([`${FIRST}.age`, 'bb', 'list']);
  });

  it('leaves the copies and their list when the lock is lost, as another run may use them', async () => {
    const staging = await failAtTheSecond();
    await expect(
      staging.undo(join(dir, ARCHIVE), () => Promise.reject(new Error('lost'))),
    ).rejects.toThrow('lost');
    await staging.discard();
    expect(await files()).toEqual([`${FIRST}.age`, 'bb', LIST, 'list'].sort());
  });

  it('takes the copies back before the list, so that a lock lost halfway leaves none without a name', async () => {
    const staging = await failAtTheSecond();
    const held = vi.fn(async () => {});
    held.mockResolvedValueOnce().mockRejectedValueOnce(new Error('lost'));
    await expect(staging.undo(join(dir, ARCHIVE), held)).rejects.toThrow('lost');
    await staging.discard();
    expect(await files()).toEqual(['bb', LIST, 'list'].sort());
  });

  it.each([
    ['is there', async () => await writeFile(join(dir, ARCHIVE), 'x')],
    ['may be there', async () => void vi.mocked(lstat).mockRejectedValueOnce(failure())],
  ])('takes nothing back when the archive %s', async (_what, arrange) => {
    const staging = await failAtTheSecond();
    await arrange();
    await staging.undo(join(dir, ARCHIVE), async () => {});
    expect(await files()).toEqual(expect.arrayContaining([`${FIRST}.age`, LIST]));
  });

  it('goes on when the disk reports a failure for a list or a copy that is in place', async () => {
    const real = await vi.importActual<typeof import('node:fs/promises')>('node:fs/promises');
    vi.mocked(link).mockImplementationOnce(async (from, to) => {
      await real.link(from, to);
      throw failure();
    });
    vi.mocked(rename).mockImplementationOnce(async (from, to) => {
      await real.rename(from, to);
      throw failure();
    });
    const staging = await stageCopies(dir, pino({ level: 'silent' }));
    await writeFile(join(staging.dir, `${FIRST}.age`), 'x');
    await writeFile(join(dir, 'list'), 'list');
    await staging.publish({ from: join(dir, 'list'), to: join(dir, LIST) }, new Map());
    expect(await files()).toEqual([`${FIRST}.age`, LIST, 'list'].sort());
  });

  async function publishOne() {
    const staging = await stageCopies(dir, pino({ level: 'silent' }));
    await writeFile(join(staging.dir, `${FIRST}.age`), 'x');
    await writeFile(join(dir, 'list'), 'list');
    const published = staging.publish({ from: join(dir, 'list'), to: join(dir, LIST) }, new Map());
    return { staging, published };
  }

  it.each([
    ['the list', link],
    ['a copy', rename],
  ])('takes %s back that got its name when the disk could not say so', async (_what, call) => {
    const real = await vi.importActual<typeof import('node:fs/promises')>('node:fs/promises');
    vi.mocked(call).mockImplementationOnce(async (from, to) => {
      await real[call === link ? 'link' : 'rename'](from, to);
      vi.mocked(lstat).mockRejectedValueOnce(failure());
      throw failure();
    });
    const { staging, published } = await publishOne();
    await expect(published).rejects.toThrow('EIO');
    await staging.undo(join(dir, ARCHIVE), async () => {});
    await staging.discard();
    expect(await files()).toEqual(['list']);
  });

  it('never takes back a list that was there before', async () => {
    await writeFile(join(dir, LIST), 'of another run');
    const { staging, published } = await publishOne();
    await expect(published).rejects.toThrow('EEXIST');
    await staging.undo(join(dir, ARCHIVE), async () => {});
    expect(await files()).toContain(LIST);
  });

  it('fails when a copy is neither at its old nor at its new name', async () => {
    vi.mocked(rename).mockImplementationOnce(async (from) => {
      await rm(from);
      throw failure();
    });
    const { published } = await publishOne();
    await expect(published).rejects.toThrow('EIO');
  });

  it('makes the folder of a copy, also when the disk reports a failure for it', async () => {
    const real = await vi.importActual<typeof import('node:fs/promises')>('node:fs/promises');
    vi.mocked(mkdir).mockImplementation(async (path, options) => {
      await real.mkdir(path, options);
      throw failure();
    });
    onTestFinished(() => void vi.mocked(mkdir).mockImplementation(real.mkdir));
    const { published } = await publishOne();
    await published;
    expect(await files()).toContain(`${FIRST}.age`);
  });

  it('takes a link to a folder for the copies, as on another disk', async () => {
    await mkdir(join(dir, 'other disk'));
    await rm(join(dir, 'media-copies'), { recursive: true, force: true });
    await symlink(join(dir, 'other disk'), join(dir, 'media-copies'));
    const { published } = await publishOne();
    await published;
    expect(await readdir(join(dir, 'other disk', FIRST.slice(0, 2)))).toEqual([`${FIRST}.age`]);
  });

  it('gives the reason when the disk cannot say what lies in the place of a folder', async () => {
    await stageCopies(dir, pino({ level: 'silent' }));
    vi.mocked(stat).mockRejectedValueOnce(failure());
    await expect(stageCopies(dir, pino({ level: 'silent' }))).rejects.toThrow('EIO');
  });

  it('counts a copy as good when only closing it fails', async () => {
    const identity = await generateIdentity();
    const recipient = await identityToRecipient(identity);
    const encrypter = backupEncrypter(recipient);
    const staging = await stageCopies(dir, pino({ level: 'silent' }));
    const store = storedFilesIn(join(dir, 'media'));
    const key = 'ab'.repeat(32);
    await store.putUnchecked(key, Buffer.from('x'));
    const sealed = await copyMedia({ stagingDir: staging.dir, recipient, encrypter }, store, key);
    if (sealed === null) throw new Error('no copy');
    await writeFile(join(dir, 'list'), 'list');
    await staging.publish({ from: join(dir, 'list'), to: join(dir, LIST) }, new Map());
    const real = await vi.importActual<typeof import('node:fs/promises')>('node:fs/promises');
    const closed = vi.fn();
    vi.mocked(open).mockImplementationOnce(async (...args) => {
      const handle = await real.open(...args);
      const close = handle.close.bind(handle);
      const fail = async () => {
        closed();
        await close();
        throw failure();
      };
      return Object.assign(handle, { close: fail });
    });
    const decrypter = new Decrypter();
    decrypter.addIdentity(identity);
    const source = { backupDir: dir, recipient, decrypter };
    expect(await opens(source, { key, mtimeMs: 0, ...sealed })).toBe(true);
    expect(closed).toHaveBeenCalled();
  });

  it('gives the reason when a folder cannot be made', async () => {
    await rm(join(dir, 'media-copies'), { recursive: true, force: true });
    await symlink(join(dir, 'nowhere/at all'), join(dir, 'media-copies'));
    await expect(stageCopies(dir, pino({ level: 'silent' }))).rejects.toThrow('EEXIST');
  });

  it('does not end the process when a stored file cannot be closed', async () => {
    const streams: Readable[] = [];
    const open = async () => {
      const late = (async function* () {
        yield Buffer.from('x');
      })();
      const stream = Readable.from(late);
      stream._destroy = (_error, done) => done(failure());
      streams.push(stream);
      return { size: 1, stream };
    };
    const files = { open } as unknown as StoredFiles;
    const target = { stagingDir: join(dir, 'gone'), recipient: '', encrypter: new Encrypter() };
    await expect(copyMedia(target, files, 'a')).rejects.toThrow('ENOENT');
    await sealOf(files, 'a');
    await new Promise((resolve) => setImmediate(resolve));
    expect(streams.map(({ destroyed }) => destroyed)).toEqual([true, true]);
  });

  it('never takes a copy for missing that it cannot look at', async () => {
    vi.mocked(lstat).mockRejectedValueOnce(failure());
    await expect(hasCopy(dir, FIRST)).rejects.toThrow('EIO');
  });
});

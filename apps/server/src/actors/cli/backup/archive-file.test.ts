import { createReadStream, existsSync } from 'node:fs';
import { link, mkdtemp, open, readdir, readlink, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { generateX25519Identity, identityToRecipient } from 'age-encryption';
import { pino } from 'pino';
import { describe, expect, it, onTestFinished, vi } from 'vitest';
import { createArchiveFile, writeSealedTar } from './archive-file.ts';
import { backupEncrypter } from './seal.ts';

vi.mock('node:fs/promises', async (original) => {
  const real = await original<typeof import('node:fs/promises')>();
  return { ...real, rm: vi.fn(real.rm), mkdtemp: vi.fn(real.mkdtemp), link: vi.fn(real.link) };
});

const SIZE = 20 * 1024 * 1024;

async function* zeros(size: number): AsyncGenerator<Uint8Array> {
  for (let sent = 0; sent < size; sent += 65_536) yield new Uint8Array(65_536);
}

describe.skipIf(!existsSync('/dev/full'))('an archive on a full disk', () => {
  it.each([65_536, SIZE])('fails with the error of the disk, at %i bytes', async (size) => {
    const encrypter = backupEncrypter(await identityToRecipient(await generateX25519Identity()));
    const handle = await open('/dev/full', 'w');
    const written = writeSealedTar(handle, encrypter, new Date(), (add) =>
      add('db.dump', size, () => zeros(size)),
    );
    await expect(written).rejects.toMatchObject({ code: 'ENOSPC' });
    await handle.close().catch(() => undefined);
  });

  it('closes the file it read, so that deleting it gives the space back', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'kronaut-full-'));
    onTestFinished(() => rm(dir, { recursive: true, force: true }));
    const dump = join(dir, 'db.dump');
    await writeFile(dump, Buffer.alloc(SIZE));
    const encrypter = backupEncrypter(await identityToRecipient(await generateX25519Identity()));
    const handle = await open('/dev/full', 'w');
    const written = writeSealedTar(handle, encrypter, new Date(), (add) =>
      add('db.dump', SIZE, () => createReadStream(dump)),
    );
    await expect(written).rejects.toMatchObject({ code: 'ENOSPC' });
    await handle.close().catch(() => undefined);
    await vi.waitFor(async () => {
      const fds = await readdir('/proc/self/fd');
      const targets = await Promise.all(
        fds.map((fd) => readlink(join('/proc/self/fd', fd)).catch(() => '')),
      );
      expect(targets).not.toContain(dump);
    });
  });
});

describe('writeSealedTar', () => {
  it('says that a file shrank while it was read, and not that the archive closed', async () => {
    const encrypter = backupEncrypter(await identityToRecipient(await generateX25519Identity()));
    const handle = await open('/dev/null', 'w');
    const written = writeSealedTar(handle, encrypter, new Date(), (add) =>
      add('db.dump', SIZE, () => zeros(65_536)),
    );
    await expect(written).rejects.toThrow('Size mismatch');
    await handle.close().catch(() => undefined);
  });

  it('fails with the error of the disk also when the next file was not begun yet', async () => {
    const encrypter = backupEncrypter(await identityToRecipient(await generateX25519Identity()));
    const handle = await open('/dev/null', 'r');
    const next = vi.fn(() => zeros(65_536));
    const written = writeSealedTar(handle, encrypter, new Date(), async (add) => {
      await add('db.dump', 65_536, () => zeros(65_536));
      await new Promise((later) => setTimeout(later, 100));
      await add('media.jsonl', 65_536, next);
    });
    await expect(written).rejects.toMatchObject({ code: 'EBADF' });
    expect(next).not.toHaveBeenCalled();
    await handle.close().catch(() => undefined);
  });

  it('fails with the error of the source, not with the one of the closed archive', async () => {
    const encrypter = backupEncrypter(await identityToRecipient(await generateX25519Identity()));
    const handle = await open('/dev/null', 'w');
    async function* broken(): AsyncGenerator<Uint8Array> {
      yield new Uint8Array(65_536);
      throw new Error('the dump is unreadable');
    }
    const written = writeSealedTar(handle, encrypter, new Date(), (add) =>
      add('db.dump', SIZE, broken),
    );
    await expect(written).rejects.toThrow('the dump is unreadable');
    await handle.close().catch(() => undefined);
  });
});

describe('createArchiveFile', () => {
  const failure = (code: string) => Object.assign(new Error(code), { code });

  async function make(write: () => Promise<string>, before = async () => {}) {
    const dir = await mkdtemp(join(tmpdir(), 'kronaut-archive-'));
    onTestFinished(() => rm(dir, { recursive: true, force: true }));
    const logs: unknown[] = [];
    const logger = pino({}, { write: (line: string) => logs.push(JSON.parse(line)) });
    const made = createArchiveFile(join(dir, 'a.age'), before, write, logger);
    const result = await made.catch((error: unknown) => error);
    return { result, logs, left: await readdir(dir) };
  }

  it('leaves nothing when there is no room even for the work dir', async () => {
    const { result, left } = await make(
      async () => '',
      async () => void vi.mocked(mkdtemp).mockRejectedValueOnce(failure('ENOSPC')),
    );
    expect(result).toMatchObject({ code: 'ENOSPC' });
    expect(left).toEqual([]);
  });

  it('keeps an archive that has its name although the disk reports a failure', async () => {
    const real = await vi.importActual<typeof import('node:fs/promises')>('node:fs/promises');
    const { result, left } = await make(
      async () => 'done',
      async () =>
        void vi.mocked(link).mockImplementationOnce(async (from, to) => {
          await real.link(from, to);
          throw failure('EIO');
        }),
    );
    expect(result).toMatchObject({ result: 'done' });
    expect(left).toEqual(['a.age']);
  });

  it.each([
    ['keeps the first error', () => Promise.reject(failure('ENOSPC')), { code: 'ENOSPC' }, []],
    ['keeps a good archive', async () => 'done', { result: 'done' }, ['a.age']],
  ])('%s when the work dir cannot be removed', async (_what, write, expected, named) => {
    const { result, logs, left } = await make(write, async () => {
      vi.mocked(rm).mockRejectedValueOnce(failure('EBUSY'));
    });
    expect(result).toMatchObject(expected);
    expect(logs).toMatchObject([{ error: 'EBUSY' }]);
    expect(left.filter((name) => !name.startsWith('.kronaut-export-'))).toEqual(named);
  });
});

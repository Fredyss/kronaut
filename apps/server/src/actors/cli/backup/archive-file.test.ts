import { createReadStream, existsSync } from 'node:fs';
import { mkdtemp, open, readdir, readlink, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { generateIdentity, identityToRecipient } from 'age-encryption';
import { describe, expect, it, onTestFinished, vi } from 'vitest';
import { writeSealedTar } from './archive-file.ts';
import { backupEncrypter } from './seal.ts';

const SIZE = 20 * 1024 * 1024;

async function* zeros(size: number): AsyncGenerator<Uint8Array> {
  for (let sent = 0; sent < size; sent += 65_536) yield new Uint8Array(65_536);
}

describe.skipIf(!existsSync('/dev/full'))('an archive on a full disk', () => {
  it.each([65_536, SIZE])('fails with the error of the disk, at %i bytes', async (size) => {
    const encrypter = backupEncrypter(await identityToRecipient(await generateIdentity()));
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
    const encrypter = backupEncrypter(await identityToRecipient(await generateIdentity()));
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
    const encrypter = backupEncrypter(await identityToRecipient(await generateIdentity()));
    const handle = await open('/dev/null', 'w');
    const written = writeSealedTar(handle, encrypter, new Date(), (add) =>
      add('db.dump', SIZE, () => zeros(65_536)),
    );
    await expect(written).rejects.toThrow('Size mismatch');
    await handle.close().catch(() => undefined);
  });

  it('fails with the error of the disk also when the next file was not begun yet', async () => {
    const encrypter = backupEncrypter(await identityToRecipient(await generateIdentity()));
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
    const encrypter = backupEncrypter(await identityToRecipient(await generateIdentity()));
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

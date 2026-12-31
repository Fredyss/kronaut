import { existsSync } from 'node:fs';
import { open } from 'node:fs/promises';
import { generateIdentity, identityToRecipient } from 'age-encryption';
import { describe, expect, it } from 'vitest';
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
      add('db.dump', size, zeros(size)),
    );
    await expect(written).rejects.toMatchObject({ code: 'ENOSPC' });
    await handle.close().catch(() => undefined);
  });
});

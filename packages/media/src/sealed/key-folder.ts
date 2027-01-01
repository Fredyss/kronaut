import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { type MediaKeys, mediaKeys } from './keys.ts';

const VERSION = /^[1-9][0-9]{0,8}$/;
const KEY = /^[A-Za-z0-9+/]{43}=?$/;

export class MediaKeyFolderError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'MediaKeyFolderError';
  }
}

async function keyIn(path: string): Promise<Buffer> {
  const text = await readFile(path, 'utf8').catch((cause: unknown) => {
    throw new MediaKeyFolderError(`the media key ${path} can't be read`, { cause });
  });
  if (!KEY.test(text.trim())) {
    throw new MediaKeyFolderError(
      `${path} doesn't hold a media key. Bring back the file from your copy of the secrets, or delete it when the key is lost for good`,
    );
  }
  return Buffer.from(text.trim(), 'base64');
}

async function versionsIn(dir: string): Promise<Map<number, Buffer>> {
  const names = await readdir(dir).catch((cause: unknown) => {
    throw new MediaKeyFolderError(`the folder of the media keys ${dir} can't be read`, { cause });
  });
  const versions = new Map<number, Buffer>();
  for (const name of names.filter((each) => VERSION.test(each))) {
    versions.set(Number(name), await keyIn(join(dir, name)));
  }
  return versions;
}

// One file for each version, named by its number. New files take the newest version there is at the start. A file with a
// newer one was written by a process that started later, so its key is looked up then.
export async function mediaKeysIn(dir: string): Promise<MediaKeys> {
  const known = await versionsIn(dir);
  if (known.size === 0) {
    throw new MediaKeyFolderError(
      `there is no media key in ${dir}. Bring back every file from your copy of the secrets. Only on a new server, or when all of them are lost for good, run init-secrets.sh, which makes a new one`,
    );
  }
  return {
    newest: mediaKeys(known).newest,
    async of(version) {
      if (!known.has(version)) {
        for (const [added, key] of await versionsIn(dir))
          if (!known.has(added)) known.set(added, key);
      }
      return known.get(version);
    },
    all: () => known,
  };
}

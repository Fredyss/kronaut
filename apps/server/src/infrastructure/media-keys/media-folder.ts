import { join } from 'node:path';
import type { Database } from '@kronaut/db';
import {
  createLocalStore,
  createStaging,
  holdsPlainFile,
  type MediaKeys,
  type MediaStore,
  mediaStateIn,
  type Sealing,
  type Staging,
  TEMPORARY_NAME,
  writeMediaState,
} from '@kronaut/media';
import type { Logger } from 'pino';
import { exportsDirIn } from '../../base/config/exports-dir.ts';
import { compareMediaKeys, knownMediaKeys, readMediaKeys, recordMediaKeys } from './media-keys.ts';

export interface MediaPlaces {
  readonly dataDir: string;
  readonly mediaKeysDir: string;
}

// A finished export, or one that is being written.
const EXPORT = /^[0-9a-f-]{36}\.(?:zip|[0-9a-f-]{36}\.part)$/;

const mediaDirIn = ({ dataDir }: MediaPlaces) => join(dataDir, 'media');

// Once plain files are refused they stay so: only an import or a lost key changes that, and both need the app stopped.
function sealingOf(db: Database, keys: MediaKeys): Sealing {
  let refused = false;
  return {
    keys,
    async allowsPlain() {
      if (!refused) refused = !(await knownMediaKeys(db)).allowsPlain;
      return !refused;
    },
  };
}

// What the change-over to encrypted files needs apart from the files that rows name.
export interface Encrypting {
  // Of the newest media key.
  readonly version: number;
  // Whether a part of an upload, an export or a temporary file is still plain. They go by themselves.
  holdsPlain(): Promise<boolean>;
  // Writes down for the media server what the database says about the keys (ADR-0124).
  tellMediaServer(): Promise<void>;
}

export interface MediaFolder {
  readonly store: MediaStore;
  readonly staging: Staging;
  readonly sealing: Sealing;
  readonly encrypting: Encrypting;
}

export async function openMediaFolder(db: Database, places: MediaPlaces): Promise<MediaFolder> {
  const keys = await readMediaKeys(places.mediaKeysDir);
  await recordMediaKeys(db, places.mediaKeysDir, keys);
  const mediaDir = mediaDirIn(places);
  const sealing = sealingOf(db, keys);
  const staging = createStaging(join(mediaDir, '.staging'), sealing);
  return {
    store: createLocalStore(mediaDir, sealing),
    staging,
    sealing,
    encrypting: {
      version: keys.newest.version,
      holdsPlain: async () =>
        (await staging.holdsPlain()) ||
        (await holdsPlainFile(join(mediaDir, '.tmp'), TEMPORARY_NAME)) ||
        (await holdsPlainFile(exportsDirIn(places.dataDir), EXPORT)),
      tellMediaServer: async () => writeMediaState(mediaDir, keys, await knownMediaKeys(db)),
    },
  };
}

export async function openMediaFolderForBroker(
  db: Database,
  places: MediaPlaces,
): Promise<MediaStore> {
  const keys = await readMediaKeys(places.mediaKeysDir);
  await compareMediaKeys(db, places.mediaKeysDir, keys);
  return createLocalStore(mediaDirIn(places), sealingOf(db, keys));
}

export interface ServedMediaFolder {
  readonly store: MediaStore;
  // False while there is no valid state file. Nothing is served then.
  ready(): Promise<boolean>;
}

export async function openMediaFolderToServe(
  places: MediaPlaces,
  logger: Logger,
): Promise<ServedMediaFolder> {
  const keys = await readMediaKeys(places.mediaKeysDir);
  const current = mediaStateIn(mediaDirIn(places), keys);
  let fault: string | undefined;
  const noted = (message: string | undefined): void => {
    if (message === fault) return;
    fault = message;
    if (message === undefined) logger.info('the state file of the media folder is valid again');
    else {
      logger.error(
        `no media is served, because of the state file of the media folder: ${message}. The app writes it when it starts`,
      );
    }
  };
  return {
    store: createLocalStore(mediaDirIn(places), {
      keys,
      allowsPlain: async () => (await current()).allowsPlain,
    }),
    async ready() {
      try {
        await current();
      } catch (err) {
        noted(err instanceof Error ? err.message : 'it could not be read');
        return false;
      }
      noted(undefined);
      return true;
    },
  };
}

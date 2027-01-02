import { randomBytes, randomUUID } from 'node:crypto';
import { mkdir, mkdtemp, readFile, rm, unlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createDatabase, type Database } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { fingerprintOf, storageKey, storedFilesIn, writeSealed } from '@kronaut/media';
import { putBytes, stagePart, toChunks } from '@kronaut/media/testing';
import { sql } from 'kysely';
import { pino } from 'pino';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  type MediaPlaces,
  openMediaFolder,
  openMediaFolderForBroker,
  openMediaFolderToServe,
} from './media-folder.ts';
import { encryptedVersion, recordEncrypted } from './media-keys.ts';

const BYTES = Buffer.from('a picture');
const KEY = storageKey(randomUUID(), randomBytes(32));
const SYSTEM = { kind: 'system' } as const;

let test: TestDatabase;
let owner: Database;
let app: Database;
let broker: Database;
let root: string;
let places: MediaPlaces;
let first: Buffer;

beforeAll(async () => {
  test = await startTestDatabase();
  owner = createDatabase({ connectionString: test.ownerUrl });
  app = createDatabase({ connectionString: test.appUrl });
  broker = createDatabase({ connectionString: test.brokerUrl });
  await app.withActor(SYSTEM, (trx) =>
    sql`select instance_fence(${randomUUID()}::uuid)`.execute(trx),
  );
});

afterAll(async () => {
  await Promise.all([owner?.destroy(), app?.destroy(), broker?.destroy()]);
  await test?.stop();
});

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'kronaut-media-folder-'));
  places = { dataDir: root, mediaKeysDir: await mkdtemp(join(root, 'keys-')) };
  first = await addKey(1);
  await owner.withActor({ kind: 'cli' }, (trx) =>
    trx
      .updateTable('instance_state')
      .set({ media_keys: sql`'{}'::jsonb`, media_encrypted: null })
      .execute(),
  );
});

afterEach(() => rm(root, { recursive: true, force: true }));

async function addKey(version: number): Promise<Buffer> {
  const key = randomBytes(32);
  await writeFile(join(places.mediaKeysDir, String(version)), key.toString('base64'));
  return key;
}

const dropKey = (version: number) => unlink(join(places.mediaKeysDir, String(version)));

async function known(): Promise<unknown> {
  const state = await owner.withActor({ kind: 'cli' }, (trx) =>
    trx.selectFrom('instance_state').select('media_keys').executeTakeFirstOrThrow(),
  );
  return state.media_keys;
}

const allEncrypted = () =>
  owner.withActor({ kind: 'cli' }, (trx) =>
    trx.updateTable('instance_state').set({ media_encrypted: 1 }).execute(),
  );

const logger = pino({ level: 'silent' });
const print = (key: Buffer) => fingerprintOf(key).toString('hex');

describe('the media keys at the start', () => {
  it('stores the fingerprint of each version once and starts again with the same keys', async () => {
    await openMediaFolder(app, places);
    expect(await known()).toEqual({ 1: print(first) });
    const second = await addKey(2);
    await openMediaFolder(app, places);
    await openMediaFolder(app, places);
    expect(await known()).toEqual({ 1: print(first), 2: print(second) });
  });

  it('refuses a new key in the place of a lost one, and stores nothing', async () => {
    await openMediaFolder(app, places);
    const before = await known();
    await addKey(1);
    await addKey(2);
    const refusal = /the media key 1 in .+ isn't the one that this database knows\. Bring back/;
    await expect(openMediaFolder(app, places)).rejects.toThrow(refusal);
    await expect(openMediaFolderForBroker(broker, places)).rejects.toThrow(refusal);
    expect(await known()).toEqual(before);
  });

  it('refuses while a version is missing, and names every one', async () => {
    await addKey(2);
    await addKey(3);
    await openMediaFolder(app, places);
    await dropKey(1);
    await dropKey(3);
    const refusal = /lacks the media key 1, 3\. Bring back .+ kronaut media forget-key <version>$/;
    await expect(openMediaFolder(app, places)).rejects.toThrow(refusal);
    await expect(openMediaFolderForBroker(broker, places)).rejects.toThrow(refusal);
  });

  it('lets the broker start before the app has stored a new version', async () => {
    await openMediaFolder(app, places);
    await addKey(2);
    await openMediaFolderForBroker(broker, places);
    expect(await known()).toEqual({ 1: print(first) });
  });

  it('refuses a folder without a key', async () => {
    await dropKey(1);
    await expect(openMediaFolder(app, places)).rejects.toThrow(
      /^KRONAUT_MEDIA_KEYS_DIR: there is no media key in /,
    );
  });
});

describe('a plain file from before', () => {
  const plain = () => storedFilesIn(join(root, 'media')).putUnchecked(KEY, BYTES);

  it('is read until every file is encrypted, also by a server that started earlier', async () => {
    const { store, encrypting } = await openMediaFolder(app, places);
    const forBroker = await openMediaFolderForBroker(broker, places);
    const served = await openMediaFolderToServe(places, logger);
    await encrypting.tellMediaServer();
    await plain();
    for (const each of [store, forBroker, served.store]) {
      expect((await each.open(KEY))?.size).toBe(BYTES.byteLength);
    }
    await allEncrypted();
    await encrypting.tellMediaServer();
    for (const each of [store, forBroker, served.store]) {
      await expect(each.open(KEY)).rejects.toThrow('the media file is not encrypted');
    }
  });
});

describe('what the change-over waits for beside the stored files', () => {
  const EXPORT = randomUUID();
  const upload = 'cd'.repeat(32);
  const put = async (...path: readonly string[]) => {
    await mkdir(join(root, ...path.slice(0, -1)), { recursive: true });
    await writeFile(join(root, ...path), BYTES);
  };

  it.each([
    ['a temporary file', ['media', '.tmp', 'ab'.repeat(16)]],
    ['a part of an upload', ['media', '.staging', upload, '1.part']],
    ['an export', ['exports', `${EXPORT}.zip`]],
    ['an export that is being written', ['exports', `${EXPORT}.${EXPORT}.part`]],
  ] as const)('is %s that is plain', async (_name, path) => {
    const { encrypting } = await openMediaFolder(app, places);
    expect(await encrypting.holdsPlain()).toBe(false);
    await put(...path);
    expect(await encrypting.holdsPlain()).toBe(true);
  });

  it('is no copy that a video tool works on, no foreign file and nothing encrypted', async () => {
    const { encrypting, staging, sealing, store } = await openMediaFolder(app, places);
    await stagePart(staging, { key: upload, part: 1 }, BYTES);
    await put('media', '.staging', upload, 'source');
    await put('media', '.staging', upload, 'master.mp4');
    await put('media', '.staging', '.incoming', 'ab'.repeat(16));
    await put('media', '.tmp', '.DS_Store');
    await put('exports', '.DS_Store');
    const zip = { keys: sealing.keys, name: `export:${EXPORT}`, mode: 0o600 };
    await writeSealed(join(root, 'exports', `${EXPORT}.zip`), zip, toChunks(BYTES));
    expect(await encrypting.holdsPlain()).toBe(false);
    await putBytes(store, KEY, BYTES);
    expect(await store.withFile(KEY, () => encrypting.holdsPlain())).toBe(false);
  });
});

describe('what the database keeps about the keys', () => {
  it('never goes back to an older version, and never changes a fingerprint', async () => {
    const second = await addKey(2);
    await openMediaFolder(app, places);
    await recordEncrypted(app, 2);
    await recordEncrypted(app, 1);
    await app.withActor(SYSTEM, (trx) =>
      sql`select record_media_key(1, ${fingerprintOf(second)})`.execute(trx),
    );
    expect(await known()).toEqual({ 1: print(first), 2: print(second) });
    expect(await encryptedVersion(app)).toBe(2);
  });
});

describe('the media server', () => {
  it('serves once the app has written down the keys, and stops when one is gone', async () => {
    const { store, encrypting } = await openMediaFolder(app, places);
    await putBytes(store, KEY, BYTES);
    const served = await openMediaFolderToServe(places, logger);
    expect(await served.ready()).toBe(false);
    await encrypting.tellMediaServer();
    expect(await served.ready()).toBe(true);
    expect((await served.store.open(KEY))?.size).toBe(BYTES.byteLength);
    await addKey(2);
    await (await openMediaFolder(app, places)).encrypting.tellMediaServer();
    expect(await served.ready()).toBe(true);
    await dropKey(1);
    expect(await (await openMediaFolderToServe(places, logger)).ready()).toBe(false);
  });

  it('opens a file under a version that came after its start', async () => {
    await openMediaFolder(app, places);
    const served = await openMediaFolderToServe(places, logger);
    await addKey(2);
    const { store, encrypting } = await openMediaFolder(app, places);
    await encrypting.tellMediaServer();
    await putBytes(store, KEY, BYTES);
    expect((await readFile(join(root, 'media', KEY.slice(0, 2), KEY))).readUInt32BE(12)).toBe(2);
    expect(await served.ready()).toBe(true);
    expect((await served.store.open(KEY))?.size).toBe(BYTES.byteLength);
  });
});

describe('the broker', () => {
  it('opens a file under a version that came after its start', async () => {
    await openMediaFolder(app, places);
    const forBroker = await openMediaFolderForBroker(broker, places);
    await addKey(2);
    await putBytes((await openMediaFolder(app, places)).store, KEY, BYTES);
    expect((await forBroker.open(KEY))?.size).toBe(BYTES.byteLength);
  });
});

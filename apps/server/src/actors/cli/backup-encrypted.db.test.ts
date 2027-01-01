import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createKeyring } from '@kronaut/credentials';
import { createDatabase, type Database } from '@kronaut/db';
import { POSTGRES_IMAGE, startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { createLocalStore, mediaKeysIn, storageKey, storedFilesIn } from '@kronaut/media';
import { putBytes, TEST_SEALING, testKeysIn } from '@kronaut/media/testing';
import { generateIdentity, identityToRecipient } from 'age-encryption';
import { sql } from 'kysely';
import { pino } from 'pino';
import { Temporal } from 'temporal-polyfill';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { deletionLogIn } from '../../infrastructure/deletion-log/log.ts';
import { recordMediaKeys } from '../../infrastructure/media-keys/media-keys.ts';
import { type MediaDb, startMediaDb } from '../media/testing/db.ts';
import { importArchive } from './backup/import.ts';
import { formatMediaList, type MediaCopy, readMediaList } from './backup/media-list.ts';
import { type PgTools, spawnPgTools } from './backup/pg-tools.ts';
import { listNameOf } from './backup/rotation.ts';
import { type BackupDeps, runBackup } from './backup/run.ts';
import { decryptAll, untar } from './testing/archive.ts';
import { dockerLauncher, psql } from './testing.ts';

vi.mock(import('./backup/media-list.ts'), async (original) => {
  const real = await original();
  return { ...real, formatMediaList: vi.fn(real.formatMediaList) };
});

const START = Temporal.Instant.from('2026-10-01T03:30:00Z');
const PHOTO = randomBytes(300_000);
const pg = spawnPgTools(dockerLauncher(POSTGRES_IMAGE));

let test: TestDatabase;
let media: MediaDb;
let owner: Database;
let work: string;
let backupDir: string;
let mediaKeysDir: string;
let identity: string;
let key: string;
let logs: { level: number; msg: string }[] = [];
const logger = pino({ base: null }, { write: (line: string) => logs.push(JSON.parse(line)) });

beforeAll(async () => {
  test = await startTestDatabase();
  media = await startMediaDb(test, 'backup-encrypted');
  owner = createDatabase({ connectionString: test.ownerUrl });
  work = await mkdtemp(join(tmpdir(), 'kronaut-backup-encrypted-'));
  mediaKeysDir = await testKeysIn(work);
  await media.db.withActor({ kind: 'system' }, (trx) =>
    sql`select instance_fence(${randomUUID()}::uuid)`.execute(trx),
  );
  await recordMediaKeys(media.db, mediaKeysDir, await mediaKeysIn(mediaKeysDir));
  identity = await generateIdentity();
  await writeFile(join(work, 'identity.txt'), `${identity}\n`);
  const sha256 = createHash('sha256').update(PHOTO).digest();
  const { workspaceId } = media.a;
  key = storageKey(workspaceId, sha256);
  await owner.withActor({ kind: 'cli' }, (trx) =>
    trx
      .insertInto('media_assets')
      .values({
        ...{ workspace_id: workspaceId, kind: 'image', state: 'ready', storage_key: key, sha256 },
        ...{ mime: 'image/png', bytes: String(PHOTO.byteLength), width: 32, height: 18 },
      })
      .execute(),
  );
});

afterAll(async () => {
  await Promise.all([media?.stop(), owner?.destroy()]);
  await test?.stop();
  if (work !== undefined) await rm(work, { recursive: true, force: true });
});

beforeEach(async () => {
  backupDir = await mkdtemp(join(work, 'backups-'));
  await media.store.delete(key);
  await putBytes(media.store, key, PHOTO);
  logs = [];
});

type Changed = Partial<Pick<BackupDeps, 'freeBytes' | 'pg'>>;

async function backUp(day: number, changed: Changed = {}): Promise<string> {
  const deps = {
    ...{ migrationUrl: test.ownerUrl, mediaDir: media.root, pg, logger, ...changed },
    ...{ recipient: await identityToRecipient(identity), now: START.add({ hours: 24 * day }) },
    deletionLog: join(work, 'deletions.jsonl'),
  };
  return await runBackup(deps, backupDir);
}

// Enough for the archive and one copy, but not for one that can wait.
async function littleRoom(last: string): Promise<() => Promise<number>> {
  const dump = (await untar(await decryptAll(last, identity))).get('db.dump')?.byteLength ?? 0;
  return async () => dump + 1000 + PHOTO.byteLength;
}

async function copyIn(archive: string): Promise<MediaCopy> {
  const copy = (await readMediaList(listNameOf(archive))).copies.get(key);
  if (copy === undefined) throw new Error('the list has no copy');
  return copy;
}

async function restored(archive: string) {
  const dbname = `r${randomBytes(6).toString('hex')}`;
  await psql(POSTGRES_IMAGE, test.ownerUrl, `create database ${dbname}`);
  const url = new URL(test.ownerUrl);
  url.pathname = `/${dbname}`;
  const mediaDir = join(work, dbname);
  const deps = {
    ...{ migrationUrl: url.toString(), mediaDir, mediaKeysDir, lostMediaKeys: [], pg, logger },
    keyring: createKeyring(new Map([[1, randomBytes(32)]])),
    deletionLog: deletionLogIn(join(work, `data-${dbname}`), logger),
  };
  await importArchive(deps, archive, join(work, 'identity.txt'));
  const opened = await createLocalStore(mediaDir, TEST_SEALING).open(key);
  const chunks: Buffer[] = [];
  for await (const chunk of opened?.stream ?? []) chunks.push(Buffer.from(chunk));
  return { photo: Buffer.concat(chunks), sealed: await readFile(pathIn(mediaDir)) };
}

const pathIn = (root: string) => join(root, key.slice(0, 2), key);

describe('nightly backups while the stored files are encrypted', () => {
  it('list and restore the file as it is each night, and copy it once more only when there is room', async () => {
    await media.store.delete(key);
    await storedFilesIn(media.root).putUnchecked(key, PHOTO);
    const plain = await backUp(0);
    await media.store.delete(key);
    await putBytes(media.store, key, PHOTO);
    logs = [];

    const waiting = await backUp(1, { freeBytes: await littleRoom(plain) });
    expect(await copyIn(waiting)).toEqual(await copyIn(plain));
    expect(logs.filter(({ level }) => level > 30)).toMatchObject([{ level: 40, files: 1 }]);
    expect((await restored(waiting)).photo).toEqual(PHOTO);

    const encrypted = await backUp(2);
    const next = await backUp(3);
    expect(await copyIn(next)).toEqual(await copyIn(encrypted));
    expect(await copyIn(next)).toMatchObject({ mediaSeal: expect.any(String) });
    const copies = await readdir(join(backupDir, 'media-copies'), { recursive: true });
    expect(copies.filter((name) => name.endsWith('.age'))).toHaveLength(2);
    const { photo, sealed } = await restored(next);
    expect(photo).toEqual(PHOTO);
    expect(sealed).toEqual(await readFile(pathIn(media.root)));
    expect(sealed.includes(PHOTO.subarray(0, 32))).toBe(false);
  });

  it('mark the copy of a file whose row says that it is damaged', async () => {
    const mark = (damaged_at: Date | null) =>
      owner.withActor({ kind: 'cli' }, (trx) =>
        trx
          .updateTable('media_assets')
          .set({ damaged_at })
          .where('storage_key', '=', key)
          .execute(),
      );
    expect((await copyIn(await backUp(0))).doubtful).toBeUndefined();
    await mark(new Date());
    expect((await copyIn(await backUp(1))).doubtful).toBe(true);
    await mark(null);
    expect((await copyIn(await backUp(2))).doubtful).toBe(true);
  });

  it('dump a database from before the logos and the media keys', async () => {
    const run = (change: string) => psql(POSTGRES_IMAGE, test.ownerUrl, change);
    await run('alter table brand_logos rename to later_logos');
    await run('alter table instance_state rename media_keys to later_keys');
    try {
      expect((await copyIn(await backUp(0))).doubtful).toBeUndefined();
    } finally {
      await run('alter table instance_state rename later_keys to media_keys');
      await run('alter table later_logos rename to brand_logos');
    }
  });

  it('know the files of a server that gets its first media key while the dump runs', async () => {
    const setKeys = (keys: unknown) =>
      owner.withActor({ kind: 'cli' }, (trx) =>
        sql`update instance_state set media_keys = ${JSON.stringify(keys)}::jsonb`.execute(trx),
      );
    const { media_keys } = await owner.withActor({ kind: 'cli' }, (trx) =>
      trx.selectFrom('instance_state').select('media_keys').executeTakeFirstOrThrow(),
    );
    await setKeys({});
    await media.store.delete(key);
    await storedFilesIn(media.root).putUnchecked(key, PHOTO);
    const plain = await backUp(0);
    logs = [];
    const dump: PgTools['dump'] = async (...args) => {
      await pg.dump(...args);
      await setKeys(media_keys);
      await media.store.delete(key);
      await putBytes(media.store, key, PHOTO);
    };
    const changed = { freeBytes: await littleRoom(plain), pg: { ...pg, dump } };
    expect(await copyIn(await backUp(1, changed))).toEqual(await copyIn(plain));
    expect(logs.filter(({ level }) => level > 30)).toMatchObject([{ level: 40, files: 1 }]);
  });

  it('make no archive when its list of files can’t be read back', async () => {
    const real = vi.mocked(formatMediaList).getMockImplementation();
    vi.mocked(formatMediaList).mockImplementationOnce(async function* (recipient, copies) {
      for await (const line of real?.(recipient, copies) ?? []) {
        yield line.replace(/"mediaSeal":"../, '"mediaSeal":"');
      }
    });
    await expect(backUp(0)).rejects.toThrow('list of media files is damaged');
    expect((await readdir(backupDir)).filter((name) => name.endsWith('.age'))).toEqual([]);
  });
});

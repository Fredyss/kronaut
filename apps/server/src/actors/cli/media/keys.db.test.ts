import { execFile } from 'node:child_process';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createKeyring } from '@kronaut/credentials';
import { createDatabase, type Database } from '@kronaut/db';
import { POSTGRES_IMAGE, startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { createLocalStore, fingerprintOf, mediaKeysIn } from '@kronaut/media';
import { putBytes } from '@kronaut/media/testing';
import { generateIdentity, identityToRecipient } from 'age-encryption';
import { sql } from 'kysely';
import { pino } from 'pino';
import { Temporal } from 'temporal-polyfill';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { deletionLogIn } from '../../../infrastructure/deletion-log/log.ts';
import { recordMediaKeys } from '../../../infrastructure/media-keys/media-keys.ts';
import { exportArchive } from '../backup/export.ts';
import { importArchive } from '../backup/import.ts';
import type { Manifest } from '../backup/manifest.ts';
import { type PgTools, spawnPgTools } from '../backup/pg-tools.ts';
import { forgetMediaKeys } from '../backup/target.ts';
import { dockerLauncher, psql } from '../testing.ts';
import { forgetKey, openFiles } from './files.ts';

const SYSTEM = { kind: 'system' } as const;
const CLI = { kind: 'cli' } as const;
const [ONE, TWO] = ['0a'.repeat(32), 'ff'.repeat(32)] as const;
const PHOTO = Buffer.from('a photo');
const CLI_PATH = join(import.meta.dirname, '../../../cli.ts');
const logger = pino({ level: 'silent' });
const pg = spawnPgTools(dockerLauncher(POSTGRES_IMAGE));

let test: TestDatabase;
let owner: Database;
let app: Database;
let operator: Database;
let work: string;
let root: string;
let keysDir: string;
let mediaDir: string;
let identity: string;

beforeAll(async () => {
  test = await startTestDatabase();
  owner = createDatabase({ connectionString: test.ownerUrl });
  app = createDatabase({ connectionString: test.appUrl });
  operator = createDatabase({ connectionString: test.operatorUrl });
  await app.withActor(SYSTEM, (trx) =>
    sql`select instance_fence(${randomUUID()}::uuid)`.execute(trx),
  );
  work = await mkdtemp(join(tmpdir(), 'kronaut-cli-media-keys-'));
  identity = await generateIdentity();
  await writeFile(join(work, 'identity.txt'), `${identity}\n`);
});

afterAll(async () => {
  await Promise.all([owner?.destroy(), app?.destroy(), operator?.destroy()]);
  await test?.stop();
  if (work !== undefined) await rm(work, { recursive: true, force: true });
});

const state = (db: Database) =>
  db.withActor(CLI, (trx) =>
    trx
      .selectFrom('instance_state')
      .select(['media_keys', 'media_encrypted'])
      .executeTakeFirstOrThrow(),
  );

const forgotten = (db: Database) =>
  db.withActor(CLI, async (trx) => {
    const events = await trx
      .selectFrom('security_events')
      .select('detail')
      .where('kind', '=', 'cli.media_key_forgotten')
      .execute();
    return events.map(({ detail }) => detail);
  });

async function addKey(version: number, dir = keysDir): Promise<string> {
  const key = randomBytes(32);
  await mkdir(dir, { recursive: true });
  await writeFile(join(dir, String(version)), key.toString('base64'));
  return fingerprintOf(key).toString('hex');
}

const recordKeys = async () => recordMediaKeys(app, keysDir, await mediaKeysIn(keysDir));

const setEncrypted = (version: number) =>
  owner.withActor(CLI, (trx) =>
    trx.updateTable('instance_state').set({ media_encrypted: version }).execute(),
  );

const storeIn = async (dir: string, keys = keysDir) =>
  createLocalStore(dir, { keys: await mediaKeysIn(keys), allowsPlain: async () => false });

beforeEach(async () => {
  root = await mkdtemp(join(work, 'run-'));
  [keysDir, mediaDir] = [join(root, 'keys'), join(root, 'media')];
  await owner.withActor(CLI, async (trx) => {
    await trx
      .updateTable('instance_state')
      .set({ media_keys: sql`'{}'::jsonb`, media_encrypted: null })
      .execute();
    await trx.deleteFrom('security_events').execute();
  });
});

async function archive(tools: PgTools = pg): Promise<{ file: string; manifest: Manifest }> {
  const file = join(root, 'backup.age');
  const { manifest } = await exportArchive(
    {
      ...{ migrationUrl: test.ownerUrl, mediaDir, pg: tools, logger },
      recipient: await identityToRecipient(identity),
      now: Temporal.Now.instant(),
    },
    file,
  );
  return { file, manifest };
}

async function emptyDatabase(): Promise<{ dbname: string; url: string }> {
  const dbname = `r${randomBytes(6).toString('hex')}`;
  await psql(POSTGRES_IMAGE, test.ownerUrl, `create database ${dbname}`);
  const url = new URL(test.ownerUrl);
  url.pathname = `/${dbname}`;
  return { dbname, url: url.toString() };
}

async function restore(
  file: string,
  mediaKeysDir: string,
  lostMediaKeys: readonly number[] = [],
  afterwards: string | null = null,
) {
  const { dbname, url } = await emptyDatabase();
  const tools: PgTools = {
    ...pg,
    async restore(...args) {
      await pg.restore(...args);
      if (afterwards !== null) await psql(POSTGRES_IMAGE, url, afterwards);
    },
  };
  const deps = {
    ...{ migrationUrl: url, mediaDir: join(root, dbname), pg: tools, logger },
    ...{ mediaKeysDir, lostMediaKeys },
    keyring: createKeyring(new Map([[1, randomBytes(32)]])),
    deletionLog: deletionLogIn(join(root, `data-${dbname}`), logger),
  };
  await importArchive(deps, file, join(work, 'identity.txt'));
  const db = createDatabase({ connectionString: deps.migrationUrl });
  try {
    return { mediaDir: deps.mediaDir, state: await state(db), forgotten: await forgotten(db) };
  } finally {
    await db.destroy();
  }
}

async function read(dir: string, key: string): Promise<Buffer> {
  const opened = await (await storeIn(dir)).open(key);
  const chunks: Buffer[] = [];
  for await (const chunk of opened?.stream ?? []) chunks.push(Buffer.from(chunk));
  return Buffer.concat(chunks);
}

describe('the media keys in a backup', () => {
  it('names every key with its fingerprint, and restores the files as they are when all are there', async () => {
    const [first, second] = [await addKey(1), await addKey(2)];
    await recordKeys();
    await setEncrypted(2);
    await putBytes(await storeIn(mediaDir), ONE, PHOTO);
    const { file, manifest } = await archive();
    expect(manifest.media_keys).toEqual({ 1: first, 2: second });
    const restored = await restore(file, keysDir);
    expect(await read(restored.mediaDir, ONE)).toEqual(PHOTO);
    expect(restored.state).toEqual({ media_keys: { 1: first, 2: second }, media_encrypted: null });
    expect(restored.forgotten).toEqual([]);
  });

  it('names a key that was added while the backup ran, and is restored without it when it is lost', async () => {
    const first = await addKey(1);
    const others = join(root, 'others');
    await mkdir(others);
    await writeFile(join(others, '1'), await readFile(join(keysDir, '1')));
    await recordKeys();
    let second = '';
    const { file, manifest } = await archive({
      ...pg,
      async dump(...args) {
        await pg.dump(...args);
        second = await addKey(2);
        await recordKeys();
      },
    });
    expect(manifest.media_keys).toEqual({ 1: first, 2: second });
    const restored = await restore(file, others, [2]);
    expect(restored.state).toEqual({ media_keys: { 1: first }, media_encrypted: null });
    expect(restored.forgotten).toEqual([]);
  });

  it('names a key that was given up while the backup ran, because its dump does too', async () => {
    const first = await addKey(1);
    await recordKeys();
    const { file, manifest } = await archive({
      ...pg,
      async dump(...args) {
        await pg.dump(...args);
        await owner.withActor(CLI, (trx) => sql`select forget_media_key(1)`.execute(trx));
      },
    });
    expect(manifest.media_keys).toEqual({ 1: first });
    expect((await restore(file, keysDir)).state.media_keys).toEqual({ 1: first });
  });

  it('may lack a key that came after it, but not be told that such a key is lost', async () => {
    const first = await addKey(1);
    await recordKeys();
    const { file } = await archive();
    await addKey(2);
    await expect(restore(file, keysDir, [2])).rejects.toThrow('names no media key 2');
    expect((await restore(file, keysDir)).state.media_keys).toEqual({ 1: first });
  });

  it('restores nothing while a key is missing or another one lies in its place', async () => {
    await addKey(1);
    await addKey(2);
    await recordKeys();
    const { file } = await archive();
    const others = join(root, 'others');
    await addKey(2, others);
    const failed = restore(file, others);
    await expect(failed).rejects.toThrow(`the media keys 1 and 2 of this backup are missing from`);
    await writeFile(join(others, '1'), await readFile(join(keysDir, '1')));
    await expect(restore(file, others)).rejects.toThrow('media key 2 of this backup is missing');
    await expect(restore(file, others, [1, 2])).rejects.toThrow('media key 1 is there');
    expect((await readdir(root)).filter((name) => /^(r|data-r)/.test(name))).toEqual([]);
  });

  it('restores without a key that is lost for good, and drops its fingerprint', async () => {
    const first = await addKey(1);
    await addKey(2);
    await recordKeys();
    const { file } = await archive();
    const others = join(root, 'others');
    await mkdir(others);
    await writeFile(join(others, '1'), await readFile(join(keysDir, '1')));
    const restored = await restore(file, others, [2, 2]);
    expect(restored.state).toEqual({ media_keys: { 1: first }, media_encrypted: null });
    expect(restored.forgotten).toEqual([{ version: 2 }]);
    const failed = restore(file, others, [2], 'drop function forget_media_key');
    await expect(failed).rejects.toThrow(/the database is restored .* forget_media_key/);
  });
});

it('a database from before there were media keys has none to drop', async () => {
  const { url } = await emptyDatabase();
  await psql(
    POSTGRES_IMAGE,
    url,
    'create table instance_state (); insert into instance_state default values',
  );
  await expect(forgetMediaKeys(url, [1])).resolves.toBeUndefined();
});

const forget = (version: number) => forgetKey({ db: operator, mediaKeysDir: keysDir }, version);

describe('with every media key lost', () => {
  const newKeys = async () => {
    await addKey(1);
    await addKey(2);
    await recordKeys();
    await putBytes(await storeIn(mediaDir), ONE, PHOTO);
    const { file } = await archive();
    await rm(keysDir, { recursive: true });
    return { file, anew: await addKey(1) };
  };

  it('a server starts with a new one, and its files don’t open', async () => {
    const { anew } = await newKeys();
    await expect(recordKeys()).rejects.toThrow('forget-key');
    await forget(1);
    await expect(recordKeys()).rejects.toThrow('forget-key');
    await forget(2);
    await recordKeys();
    expect((await state(owner)).media_keys).toEqual({ 1: anew });
    const sha256 = createHash('sha256').update(PHOTO).digest();
    expect((await (await storeIn(mediaDir)).check(ONE, sha256)).state).toBe('damaged');
  });

  it('a file that holds no key is deleted first, then the key is given up', async () => {
    await addKey(1);
    await recordKeys();
    await writeFile(join(keysDir, '1'), '');
    await expect(forget(1)).rejects.toThrow('or delete it when the key is lost for good');
    await rm(join(keysDir, '1'));
    await expect(forget(1)).rejects.toThrow('run init-secrets.sh, which makes a new one');
    const anew = await addKey(1);
    await forget(1);
    await recordKeys();
    expect((await state(owner)).media_keys).toEqual({ 1: anew });
  });

  it('a backup is restored with its database whole', async () => {
    const { file } = await newKeys();
    const restored = await restore(file, keysDir, [1, 2]);
    expect(restored.state).toEqual({ media_keys: {}, media_encrypted: null });
    expect(restored.forgotten).toEqual([{ version: 1 }, { version: 2 }]);
  });
});

describe('kronaut media', () => {
  it('gives up a key that is lost, once the server is stopped', async () => {
    await addKey(1);
    await addKey(2);
    await recordKeys();
    await setEncrypted(2);
    const known = await state(owner);
    await expect(forget(2)).rejects.toThrow('media key 2 is there');
    await expect(forget(3)).rejects.toThrow('this database knows no media key 3');
    await rm(join(keysDir, '2'));
    const servers = ['all', 'api', 'worker', 'broker', `jobs-${randomUUID()}`];
    for (const applicationName of servers.map((name) => `kronaut-${name}`)) {
      const running = createDatabase({ connectionString: test.appUrl, applicationName });
      await running.withActor(SYSTEM, async () => {
        await expect(forget(2)).rejects.toThrow('Kronaut is still running');
      });
      await running.destroy();
    }
    expect(await state(owner)).toEqual(known);
    await forget(2);
    expect(await state(owner)).toEqual({
      media_keys: { 1: (known.media_keys as Record<string, string>)['1'] },
      media_encrypted: null,
    });
    expect(await forgotten(owner)).toEqual([{ version: 2 }]);
  });

  it('turns encrypted files into plain ones and names those it can’t open', async () => {
    await addKey(1);
    await putBytes(await storeIn(mediaDir), ONE, PHOTO);
    const out = join(root, 'plain');
    const open = () => openFiles({ mediaKeysDir: keysDir, logger }, mediaDir, out);
    expect(await open()).toEqual({ files: 1, kept: 0 });
    expect(await readFile(join(out, ONE))).toEqual(PHOTO);
    expect(await open()).toEqual({ files: 0, kept: 1 });
    const command = ['media', 'open', mediaDir, '--out', out];
    expect(await kronaut(command)).toBe(
      `0 media files written to ${out}\n1 media file was there already and stays as it is\n`,
    );
    await addKey(1, join(root, 'others'));
    await putBytes(await storeIn(mediaDir, join(root, 'others')), TWO, PHOTO);
    await expect(
      openFiles({ mediaKeysDir: keysDir, logger }, mediaDir, join(root, 'again')),
    ).rejects.toThrow('1 media file could not be opened');
    expect(await readdir(join(root, 'again'))).toEqual([ONE]);
  });

  it('says so when there is no media file to open', async () => {
    await addKey(1);
    const open = (from: string) =>
      openFiles({ mediaKeysDir: keysDir, logger }, from, join(root, 'plain'));
    const nowhere = join(root, 'nowhere');
    await expect(open(nowhere)).rejects.toThrow(`no media file was found in ${nowhere}`);
    await mkdir(mediaDir);
    await expect(open(mediaDir)).rejects.toThrow(`no media file was found in ${mediaDir}`);
  });

  const kronaut = (args: readonly string[], more: NodeJS.ProcessEnv = {}): Promise<string> => {
    const env = {
      ...{ PATH: process.env.PATH, LANG: 'C', KRONAUT_MEDIA_KEYS_DIR: keysDir },
      KRONAUT_OPERATOR_DATABASE_URL: test.operatorUrl,
      ...more,
    };
    return new Promise((resolve) => {
      execFile(process.execPath, [CLI_PATH, ...args], { env }, (_, out, err) => resolve(out + err));
    });
  };

  it('only says what giving up a key would do until it is confirmed', async () => {
    await addKey(1);
    await recordKeys();
    const known = await state(owner);
    await addKey(1);
    expect(await kronaut(['media', 'forget-key', '1'])).toContain('Add --yes to do it');
    expect(await state(owner)).toEqual(known);
    const done = await kronaut(['media', 'forget-key', '1', '--yes']);
    expect(done).toContain('docker compose up -d --force-recreate app media broker backup');
    expect((await state(owner)).media_keys).toEqual({});
  });

  it('hands the keys that are said to be lost to the import', async () => {
    await addKey(1);
    await recordKeys();
    const { file } = await archive();
    const bin = join(root, 'bin');
    await mkdir(bin);
    for (const tool of ['pg_restore', 'psql']) {
      await writeFile(join(bin, tool), '#!/bin/sh\necho "tool (PostgreSQL) 17.12"\n', {
        mode: 0o755,
      });
    }
    const identityFile = join(work, 'identity.txt');
    const lost = ['--lost-media-key', '1', '--lost-media-key', '7'];
    const said = await kronaut(['import', file, '--identity', identityFile, ...lost], {
      PATH: `${bin}:${process.env.PATH}`,
      KRONAUT_MIGRATION_DATABASE_URL: (await emptyDatabase()).url,
      KRONAUT_DATA_DIR: join(root, 'data'),
      KRONAUT_KEK_1: randomBytes(32).toString('base64'),
    });
    expect(said).toContain('names no media key 7');
  });
});

import { createHash } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { createDatabase, type Database } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { MEDIA_IMAGE_MAX_BYTES, reencodeImage } from '@kronaut/media';
import { sql } from 'kysely';
import pino from 'pino';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { expectError } from '../../base/http/testing.ts';
import { installJobQueue } from '../../infrastructure/jobs/job-queue.ts';
import type { MediaAssetDto } from './dto.ts';
import { runMediaImport } from './import/import.ts';
import { mediaUploadRoute } from './routes.ts';
import {
  asUser,
  type MediaDb,
  mediaTrail,
  stagingUnder,
  startMediaDb,
  type Tenant,
  uuidOf,
} from './testing/db.ts';
import { importDeps, importRow, scriptedHttp, startImport } from './testing/import.ts';
import { noisyPng } from './testing/noisy-png.ts';
import { jpegFixture, NOISY_JPEG, pngFixture } from './testing.ts';

let test: TestDatabase;
let fx: MediaDb;
let owner: Database;
let a: Tenant;

beforeAll(async () => {
  test = await startTestDatabase();
  fx = await startMediaDb(test, 'putback', { staging: stagingUnder });
  ({ a } = fx);
  owner = createDatabase({ connectionString: test.ownerUrl });
  await installJobQueue(test.ownerUrl, owner);
});

afterAll(async () => {
  await owner?.destroy();
  await fx?.stop();
  await test?.stop();
});

function send(data: Uint8Array): Promise<Response> {
  const body = { dataBase64: Buffer.from(data).toString('base64') };
  return fx.call(a, 'POST', 'media', { body });
}

async function upload(data: Uint8Array): Promise<MediaAssetDto> {
  const response = await send(data);
  expect(response.status).toBe(201);
  return mediaUploadRoute.response.parse(await response.json());
}

function rowsOf(asset: { id: string }) {
  return fx.db.withTenant(a.workspaceId, asUser(a), (trx) =>
    trx.selectFrom('media_assets').selectAll().where('id', '=', uuidOf(asset)).execute(),
  );
}

function mark(asset: { id: string }, column: 'deleted_at' | 'original_purged_at' | 'damaged_at') {
  return fx.db.withTenant(a.workspaceId, asUser(a), (trx) =>
    sql`update media_assets set ${sql.ref(column)} = now() where id = ${uuidOf(asset)}`.execute(
      trx,
    ),
  );
}

async function stored(asset: { id: string }): Promise<{ key: string; bytes: Uint8Array }> {
  const [row] = await rowsOf(asset);
  if (row === undefined) throw new Error('no row');
  const opened = await fx.store.open(row.storage_key);
  if (opened === null) throw new Error('no file');
  const chunks: Buffer[] = [];
  for await (const chunk of opened.stream) chunks.push(Buffer.from(chunk));
  return { key: row.storage_key, bytes: new Uint8Array(Buffer.concat(chunks)) };
}

async function actions(asset: { id: string }): Promise<string[]> {
  return (await mediaTrail(fx.db, a, uuidOf(asset))).map((row) => row.action);
}

describe('uploading the stored file of an image', () => {
  it('gives the same image, although converting it again would give other bytes', async () => {
    const first = await upload(NOISY_JPEG);
    const { key, bytes } = await stored(first);
    expect((await reencodeImage(bytes, 'jpeg')).bytes).not.toEqual(bytes);
    const again = await upload(bytes);
    expect(again.id).toBe(first.id);
    expect((await stored(first)).key).toBe(key);
    expect((await stored(first)).bytes).toEqual(bytes);
    expect(await actions(first)).toEqual([]);
  });

  it('gives the same image when a plain conversion would be larger than an upload may be', async () => {
    const image = noisyPng({ width: 2800, height: 2800, bits: 8, kind: 'palette' });
    const plain = await reencodeImage(image, 'png', Number.POSITIVE_INFINITY);
    expect(plain.bytes.byteLength).toBeGreaterThan(MEDIA_IMAGE_MAX_BYTES);
    const first = await upload(image);
    const { bytes } = await stored(first);
    expect((await upload(bytes)).id).toBe(first.id);
  }, 60_000);

  it('puts the file of a cleared one back', async () => {
    const first = await upload(jpegFixture({ width: 41, height: 24 }));
    const { key, bytes } = await stored(first);
    await mark(first, 'original_purged_at');
    await fx.store.delete(key);

    const again = await upload(bytes);
    expect(again).toMatchObject({ id: first.id, original: 'stored' });
    expect((await stored(first)).bytes).toEqual(bytes);
    expect(await actions(first)).toEqual(['media.restored']);
  });

  it('brings a deleted one back', async () => {
    const first = await upload(jpegFixture({ width: 42, height: 24 }));
    const { bytes } = await stored(first);
    await mark(first, 'deleted_at');
    expect((await upload(bytes)).id).toBe(first.id);
    expect(await rowsOf(first)).toMatchObject([{ deleted_at: null }]);
  });

  it('replaces a file whose bytes are wrong', async () => {
    const first = await upload(pngFixture({ width: 43, height: 24 }));
    const { key, bytes } = await stored(first);
    await writeFile(join(fx.root, key.slice(0, 2), key), 'damaged');
    expect((await upload(bytes)).id).toBe(first.id);
    expect((await stored(first)).bytes).toEqual(bytes);
  });

  it('puts the file of a marked one back and takes the mark away', async () => {
    const first = await upload(jpegFixture({ width: 47, height: 24 }));
    const { key, bytes } = await stored(first);
    await mark(first, 'damaged_at');
    await fx.store.delete(key);

    const again = await upload(bytes);
    expect(again).toMatchObject({ id: first.id, original: 'stored' });
    expect((await stored(first)).bytes).toEqual(bytes);
    expect(await rowsOf(first)).toMatchObject([{ damaged_at: null }]);
    expect(await actions(first)).toEqual([]);
  });

  it('works for an import by link too', async () => {
    const first = await upload(jpegFixture({ width: 44, height: 24 }));
    const { key, bytes } = await stored(first);
    await mark(first, 'original_purged_at');
    await fx.store.delete(key);

    const { job } = await startImport(fx, a);
    const logger = pino({ level: 'silent' });
    const deps = importDeps(fx, scriptedHttp({ chunks: [bytes] }), logger);
    expect(await runMediaImport(deps, job)).toBe('done');
    expect((await importRow(fx.db, job))?.media_id).toBe(uuidOf(first));
    expect(await rowsOf(first)).toMatchObject([{ original_purged_at: null }]);
    expect((await stored(first)).bytes).toEqual(bytes);
  });
});

describe('uploading another file', () => {
  it('is refused when no conversion of it is small enough to be uploaded again', async () => {
    const image = noisyPng({ width: 6000, height: 5400, bits: 2, kind: 'gray' });
    expect(image.byteLength).toBeLessThan(MEDIA_IMAGE_MAX_BYTES);
    await expectError(await send(image), 413, 'payload_too_large');
  }, 60_000);

  it('leaves a cleared image cleared and adds a new one', async () => {
    const first = await upload(pngFixture({ width: 45, height: 24 }));
    await mark(first, 'original_purged_at');
    const other = await upload(pngFixture({ width: 46, height: 24 }));
    expect(other.id).not.toBe(first.id);
    expect((await rowsOf(first))[0]?.original_purged_at).not.toBeNull();
  });

  it('leaves a marked image marked and adds a new one', async () => {
    const first = await upload(pngFixture({ width: 48, height: 24 }));
    await mark(first, 'damaged_at');
    const other = await upload(pngFixture({ width: 49, height: 24 }));
    expect(other.id).not.toBe(first.id);
    expect((await rowsOf(first))[0]?.damaged_at).not.toBeNull();
  });

  it("doesn't take the stored file of another workspace for its own", async () => {
    const first = await upload(NOISY_JPEG);
    const { bytes } = await stored(first);
    const response = await fx.call(fx.b, 'POST', 'media', {
      body: { dataBase64: Buffer.from(bytes).toString('base64') },
    });
    const asset = mediaUploadRoute.response.parse(await response.json());
    expect(asset.id).not.toBe(first.id);
    expect(asset.sha256).not.toBe(createHash('sha256').update(bytes).digest('hex'));
  });
});

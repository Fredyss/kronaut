import { createHash } from 'node:crypto';
import { buffer } from 'node:stream/consumers';
import { decodePublicId } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { storedFilesIn } from '@kronaut/media';
import { putBytes } from '@kronaut/media/testing';
import { sql } from 'kysely';
import pino from 'pino';
import { afterAll, beforeAll, describe, expect, it, onTestFinished, vi } from 'vitest';
import { expectError } from '../../../base/http/testing.ts';
import { collectMedia } from '../gc.ts';
import { mediaGetRoute } from '../routes.ts';
import { createMediaServer } from '../server.ts';
import {
  asUser,
  clock,
  type MediaDb,
  type MediaGrant,
  stagingUnder,
  startMediaDb,
  type Tenant,
} from '../testing/db.ts';
import { type InsertedVideo, insertVideo } from '../testing/stored-video.ts';
import { pngFixture } from '../testing.ts';
import { mediaDownloadRoute } from './download.ts';
import { mediaListRoute } from './library-routes.ts';

let test: TestDatabase;
let fx: MediaDb;
let a: Tenant;

beforeAll(async () => {
  test = await startTestDatabase();
  fx = await startMediaDb(test, 'cleared', { staging: stagingUnder });
  ({ a } = fx);
});

afterAll(async () => {
  await fx?.stop();
  await test?.stop();
});

function tenant<T>(fn: (trx: TenantDb) => Promise<T>): Promise<T> {
  return fx.db.withTenant(a.workspaceId, asUser(a), fn);
}

function insert(cleared = true): Promise<InsertedVideo> {
  return insertVideo(fx.db, a, cleared ? { original_purged_at: sql`now()` } : {});
}

function get(video: { readonly id: string }, path: string, auth?: MediaGrant['auth']) {
  const options = auth === undefined ? {} : { auth };
  return fx.call(a, 'GET', `media/${video.id}${path}`, options);
}

async function damage({ id }: { readonly id: string }): Promise<{ key: string; file: Buffer }> {
  const { storage_key: key } = await tenant((trx) =>
    trx
      .updateTable('media_assets')
      .set({ damaged_at: sql<Date>`now()` })
      .where('id', '=', decodePublicId('media', id))
      .returning('storage_key')
      .executeTakeFirstOrThrow(),
  );
  const opened = await fx.store.open(key);
  if (opened === null) throw new Error('no file');
  const file = await buffer(opened.stream);
  await fx.store.delete(key);
  await putBytes(fx.store, key, Buffer.from('other bytes'));
  return { key, file };
}

describe('a cleared video', () => {
  it('stays in the library with its thumbnail and says that its file is gone', async () => {
    const video = await insert();
    const { items } = mediaListRoute.response.parse(
      await (await fx.call(a, 'GET', 'media')).json(),
    );
    const listed = items.find((item) => item.id === video.id);
    expect(listed?.original).toBe('cleared');
    expect(listed?.previewUrl).toContain(video.poster);
    const read = mediaGetRoute.response.parse(await (await get(video, '')).json());
    expect(read).toMatchObject({ original: 'cleared', playUrl: null });
  });

  it('is refused as a download, and says why', async () => {
    await expectError(await get(await insert(), '/download'), 409, 'media_cleared');
  });

  it('is cleaned up with its thumbnail 30 days after it was deleted', async () => {
    const video = await insert();
    await tenant((trx) =>
      sql`update media_assets set deleted_at = now() - interval '31 days'
           where id = ${video.uuid}`.execute(trx),
    );
    const { staging, store } = fx;
    await putBytes(store, video.poster, Buffer.from('the first frame'));
    await collectMedia(fx.db, { staging, store, logger: pino({ level: 'silent' }) });
    const left = await tenant((trx) =>
      trx.selectFrom('media_assets').select('id').where('id', '=', video.uuid).execute(),
    );
    expect(left).toEqual([]);
    expect(await store.has(video.poster)).toBe(false);
  });
});

describe('downloading a stored file', () => {
  it('gives a link that a browser saves under the original name', async () => {
    const image = await fx.ingest(a, pngFixture({ width: 9, height: 5 }), 'Logo č. 1.png');
    const response = await get(image, '/download');
    expect(response.status).toBe(200);
    const { url } = mediaDownloadRoute.response.parse(await response.json());
    const signingKey = new Uint8Array(32).fill(7);
    const served = await createMediaServer({
      store: fx.store,
      ready: async () => true,
      signingKey,
      clock,
      logger: pino({ level: 'silent' }),
    }).request(url);
    expect(served.status).toBe(200);
    expect(served.headers.get('content-disposition')).toBe(
      'attachment; filename="Logo _. 1.png"; filename*=UTF-8\'\'Logo%20%C4%8D.%201.png',
    );
    expect((await served.arrayBuffer()).byteLength).toBe(image.bytes);
  });

  it('gives a video the ending of the converted file', async () => {
    const video = await insert(false);
    const response = await get(video, '/download');
    const { url } = mediaDownloadRoute.response.parse(await response.json());
    expect(new URL(url).searchParams.get('name')).toBe('Leto.mp4');
    expect(url).toContain(video.key);
  });

  it('is refused while the file is damaged, and works again once it is good', async () => {
    const image = await fx.ingest(a, pngFixture({ width: 11, height: 5 }));
    const { key, file } = await damage(image);
    await expectError(await get(image, '/download'), 409, 'media_damaged');
    const { items } = mediaListRoute.response.parse(
      await (await fx.call(a, 'GET', 'media')).json(),
    );
    const listed = items.find((item) => item.id === image.id);
    expect(listed).toMatchObject({ original: 'damaged', previewUrl: null });

    await fx.store.put(key, file, createHash('sha256').update(file).digest());
    const response = await get(image, '/download');
    expect(mediaDownloadRoute.response.parse(await response.json()).url).toContain(key);
    const read = mediaGetRoute.response.parse(await (await get(image, '')).json());
    expect(read.original).toBe('stored');
    expect(read.previewUrl).toContain(key);
  });

  it.each([
    ['', false],
    [', also with a mark', true],
  ])('is refused for a plain file that nobody is served%s', async (_also, marked) => {
    const image = await fx.ingest(a, pngFixture({ width: marked ? 13 : 12, height: 5 }));
    const { key, file } = await damage(image);
    await fx.store.delete(key);
    await storedFilesIn(fx.root).putUnchecked(key, file);
    if (!marked) {
      await tenant((trx) =>
        sql`update media_assets set damaged_at = null where storage_key = ${key}`.execute(trx),
      );
    }
    const allows = vi.spyOn(fx.store, 'allowsPlain').mockResolvedValue(false);
    onTestFinished(() => allows.mockRestore());
    await expectError(await get(image, '/download'), 409, 'media_damaged');
    allows.mockResolvedValue(true);
    expect((await get(image, '/download')).status).toBe(200);
  });

  it('is refused until the upload is converted', async () => {
    const video = await insert(false);
    await tenant((trx) =>
      sql`update media_assets set state = 'processing' where id = ${video.uuid}`.execute(trx),
    );
    await expectError(await get(video, '/download'), 409, 'conflict');
  });

  it('is refused for a deleted one and for a scoped grant', async () => {
    const video = await insert(false);
    const scoped = await fx.grant(a, ['media:read'], true);
    await expectError(await get(video, '/download', scoped.auth), 403, 'forbidden');
    await tenant((trx) =>
      sql`update media_assets set deleted_at = now() where id = ${video.uuid}`.execute(trx),
    );
    await expectError(await get(video, '/download'), 404, 'not_found');
  });
});

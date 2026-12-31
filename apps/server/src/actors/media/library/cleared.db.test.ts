import { createHash, randomBytes } from 'node:crypto';
import { buffer } from 'node:stream/consumers';
import { decodePublicId, encodePublicId } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { storageKey } from '@kronaut/media';
import { sql } from 'kysely';
import pino from 'pino';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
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
import { pngFixture } from '../testing.ts';
import { POSTER_TRANSFORM } from '../video/process-finish.ts';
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

interface Video {
  readonly uuid: string;
  readonly id: string;
  readonly key: string;
  readonly poster: string;
}

async function insertVideo(cleared = true): Promise<Video> {
  const key = storageKey(a.workspaceId, randomBytes(32));
  const poster = storageKey(a.workspaceId, randomBytes(32));
  const uuid = await tenant(async (trx) => {
    const { id } = await trx
      .insertInto('media_assets')
      .values({
        ...{ workspace_id: a.workspaceId, kind: 'video', state: 'ready' },
        ...{ storage_key: key, sha256: randomBytes(32), mime: 'video/mp4', bytes: '10' },
        ...{ width: 640, height: 360, duration_ms: 4000, original_name: 'Leto.mov' },
        original_purged_at: cleared ? sql<Date>`now()` : null,
      })
      .returning('id')
      .executeTakeFirstOrThrow();
    await trx
      .insertInto('media_renditions')
      .values({
        ...{ workspace_id: a.workspaceId, media_asset_id: id, purpose: 'thumb_768' },
        ...{ transform_hash: POSTER_TRANSFORM, storage_key: poster, sha256: randomBytes(32) },
        ...{ mime: 'image/webp', bytes: '3' },
      })
      .execute();
    return id;
  });
  return { uuid, id: encodePublicId('media', uuid), key, poster };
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
  await fx.store.putUnchecked(key, Buffer.from('other bytes'));
  return { key, file };
}

describe('a cleared video', () => {
  it('stays in the library with its thumbnail and says that its file is gone', async () => {
    const video = await insertVideo();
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
    await expectError(await get(await insertVideo(), '/download'), 409, 'media_cleared');
  });

  it('is cleaned up with its thumbnail 30 days after it was deleted', async () => {
    const video = await insertVideo();
    await tenant((trx) =>
      sql`update media_assets set deleted_at = now() - interval '31 days'
           where id = ${video.uuid}`.execute(trx),
    );
    const { staging, store } = fx;
    await store.putUnchecked(video.poster, Buffer.from('the first frame'));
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
    const served = await createMediaServer({ store: fx.store, signingKey, clock }).request(url);
    expect(served.status).toBe(200);
    expect(served.headers.get('content-disposition')).toBe(
      'attachment; filename="Logo _. 1.png"; filename*=UTF-8\'\'Logo%20%C4%8D.%201.png',
    );
    expect((await served.arrayBuffer()).byteLength).toBe(image.bytes);
  });

  it('gives a video the ending of the converted file', async () => {
    const video = await insertVideo(false);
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

  it('is refused until the upload is converted', async () => {
    const video = await insertVideo(false);
    await tenant((trx) =>
      sql`update media_assets set state = 'processing' where id = ${video.uuid}`.execute(trx),
    );
    await expectError(await get(video, '/download'), 409, 'conflict');
  });

  it('is refused for a deleted one and for a scoped grant', async () => {
    const video = await insertVideo(false);
    const scoped = await fx.grant(a, ['media:read'], true);
    await expectError(await get(video, '/download', scoped.auth), 403, 'forbidden');
    await tenant((trx) =>
      sql`update media_assets set deleted_at = now() where id = ${video.uuid}`.execute(trx),
    );
    await expectError(await get(video, '/download'), 404, 'not_found');
  });
});

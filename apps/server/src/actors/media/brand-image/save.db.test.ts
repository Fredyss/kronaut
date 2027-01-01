import { randomUUID } from 'node:crypto';
import { createDatabase, type Database, type TenantDb } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { pino } from 'pino';
import { afterAll, beforeAll, expect, it, vi } from 'vitest';
import { lockStorageKeys } from '../../../records/original-availability/key-lock.ts';
import { picture, styleBody } from '../../../steps/brands/style/testing.ts';
import type { MediaAssetDto } from '../dto.ts';
import { collectMedia } from '../gc.ts';
import { addVideo } from '../testing/clip.ts';
import { asUser, type MediaDb, stagingUnder, startMediaDb, uuidOf } from '../testing/db.ts';

let database: TestDatabase;
let owner: Database;
let media: MediaDb;

beforeAll(async () => {
  database = await startTestDatabase();
  owner = createDatabase({ connectionString: database.ownerUrl });
  media = await startMediaDb(database, 'brand-image-save', { staging: stagingUnder });
});

afterAll(async () => {
  await media?.stop();
  await owner?.destroy();
  await database?.stop();
});

const tenant = <T>(fn: (trx: TenantDb) => Promise<T>) =>
  media.db.withTenant(media.a.workspaceId, asUser(media.a), fn);

async function send<T>(method: 'POST' | 'PUT', path: string, body?: object): Promise<T> {
  const response = await media.call(media.a, method, path, {
    key: randomUUID(),
    ...(body === undefined ? {} : { body }),
  });
  expect([path, response.ok]).toEqual([path, true]);
  return (await response.json()) as T;
}

async function brandWithStyle(): Promise<string> {
  const { id } = await send<{ id: string }>('POST', 'brands', { name: 'Saltline' });
  const dataBase64 = Buffer.from(picture('#ff0000')).toString('base64');
  const logo = await send<{ id: string }>('POST', `brands/${id}/logos`, { dataBase64 });
  await send('PUT', `brands/${id}/style`, styleBody(logo.id));
  return id;
}

async function videoWithPicture(): Promise<{ video: string; still: string }> {
  const video = await addVideo(media, Buffer.from('a clip'));
  const still = (await media.ingest(media.a, picture('#004060', 400, 500))).id;
  const row = { image_id: uuidOf({ id: still }), video_id: uuidOf({ id: video }), at_ms: 0 };
  await tenant((trx) =>
    trx
      .insertInto('media_stills')
      .values({ workspace_id: media.a.workspaceId, ...row })
      .execute(),
  );
  return { video, still };
}

async function deletedLongAgo({ id }: MediaAssetDto): Promise<string> {
  return await owner.withActor({ kind: 'cli' }, async (trx) => {
    const { storage_key } = await trx
      .updateTable('media_assets')
      .set({ deleted_at: sql<Date>`now() - interval '31 days'` })
      .where('id', '=', uuidOf({ id }))
      .returning('storage_key')
      .executeTakeFirstOrThrow();
    return storage_key;
  });
}

async function queued(trx: TenantDb): Promise<number> {
  const { rows } = await sql<{ n: number }>`
    select count(distinct pid)::int as n from pg_locks where not granted
  `.execute(trx);
  return rows[0]?.n ?? 0;
}

it('waits for nobody with the photo in hand, so a label on its video ends no request', async () => {
  const brandId = await brandWithStyle();
  const { video, still } = await videoWithPicture();
  const body = {
    ...{ brandId, photoId: still, layout: 'photo', format: 'square' },
    texts: { headline: 'Snow' },
  };
  const key = await deletedLongAgo(await send<MediaAssetDto>('POST', 'brand-images', body));
  const deps = { staging: media.staging, store: media.store, logger: pino({ level: 'silent' }) };
  const work: Promise<unknown>[] = [];
  let labelled = false;
  await tenant(async (trx) => {
    await lockStorageKeys(trx, [key]);
    const start = async (next: Promise<unknown>, waiting: number) => {
      next.catch(() => undefined);
      work.push(next);
      await vi.waitFor(async () => {
        if (!labelled) expect(await queued(trx)).toBe(waiting);
      }, 5000);
    };
    await start(collectMedia(media.db, deps), 1);
    await start(send('POST', 'brand-images', body), 2);
    const label = send('POST', `media/${video}/ai-generated`).then(() => {
      labelled = true;
    });
    await start(label, 3);
  });
  await Promise.all(work);
  expect(labelled).toBe(true);
});

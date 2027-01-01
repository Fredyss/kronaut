import { randomUUID } from 'node:crypto';
import { createDatabase, type Database, type TenantDb } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { pino } from 'pino';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { lockStorageKeys } from '../../../records/original-availability/key-lock.ts';
import { picture, styleBody } from '../../../steps/brands/style/testing.ts';
import type { MediaAssetDto } from '../dto.ts';
import { collectMedia } from '../gc.ts';
import { addVideo } from '../testing/clip.ts';
import { asUser, type MediaDb, stagingUnder, startMediaDb, uuidOf } from '../testing/db.ts';
import { oneAfterAnother, sharing } from '../testing/one-after-another.ts';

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

async function send<T>(method: 'POST' | 'PUT' | 'DELETE', path: string, body?: object): Promise<T> {
  const response = await media.call(media.a, method, path, {
    key: randomUUID(),
    ...(body === undefined ? {} : { body }),
  });
  expect([path, response.ok]).toEqual([path, true]);
  return (response.status === 204 ? undefined : await response.json()) as T;
}

async function brandWithStyle(): Promise<string> {
  const { id } = await send<{ id: string }>('POST', 'brands', {
    name: `Saltline ${randomUUID()}`,
  });
  const dataBase64 = Buffer.from(picture('#ff0000')).toString('base64');
  const logo = await send<{ id: string }>('POST', `brands/${id}/logos`, { dataBase64 });
  await send('PUT', `brands/${id}/style`, styleBody(logo.id));
  return id;
}

async function videoWithPicture(): Promise<{ video: string; still: string }> {
  const video = await addVideo(media, Buffer.from(randomUUID()));
  const still = (await media.ingest(media.a, picture(`#${randomUUID().slice(0, 6)}`, 400, 500))).id;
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

describe('a label on the video of its photo ends no request', () => {
  let video: string;
  let made: MediaAssetDto;
  let again: () => Promise<MediaAssetDto>;

  const label = () => send('POST', `media/${video}/ai-generated`);

  beforeEach(async () => {
    const brandId = await brandWithStyle();
    const pictured = await videoWithPicture();
    video = pictured.video;
    const body = {
      ...{ brandId, photoId: pictured.still, layout: 'photo', format: 'square' },
      texts: { headline: 'Snow' },
    };
    again = () => send('POST', 'brand-images', body);
    made = await again();
  });

  async function isLabelled(): Promise<boolean> {
    const { ai_generated } = await tenant((trx) =>
      trx
        .selectFrom('media_assets')
        .select('ai_generated')
        .where('id', '=', uuidOf(made))
        .executeTakeFirstOrThrow(),
    );
    return ai_generated;
  }

  it('while a purge of the same image waits for its key', async () => {
    const key = await deletedLongAgo(made);
    const deps = { staging: media.staging, store: media.store, logger: pino({ level: 'silent' }) };
    await oneAfterAnother<unknown>(media, (trx) => lockStorageKeys(trx, [key]), [
      () => collectMedia(media.db, deps),
      again,
      label,
    ]);
  });

  it('while a delete of the same image in the library waits', async () => {
    const removed = () => send('DELETE', `media/${made.id}`);
    await oneAfterAnother<unknown>(media, sharing(uuidOf(made)), [removed, again, label]);
    expect(await isLabelled()).toBe(true);
  });
});

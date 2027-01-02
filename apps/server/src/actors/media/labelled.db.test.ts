import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { decodePublicId, encodePublicId } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { storageKey } from '@kronaut/media';
import { sql } from 'kysely';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { asUser, type MediaDb, startMediaDb, uuidOf } from './testing/db.ts';
import { noisyPng } from './testing/noisy-png.ts';
import { finishPutBack } from './video/process-finish.ts';

let database: TestDatabase;
let media: MediaDb;

beforeAll(async () => {
  database = await startTestDatabase();
  media = await startMediaDb(database, 'labelled');
});

afterAll(async () => {
  await media?.stop();
  await database?.stop();
});

const tenant = <T>(fn: (trx: TenantDb) => Promise<T>) =>
  media.db.withTenant(media.a.workspaceId, asUser(media.a), fn);

function waiting(trx: TenantDb, requests: number) {
  return vi.waitFor(async () => {
    const { rows } = await sql<{ n: number }>`
      select count(distinct pid)::int as n from pg_locks where not granted
    `.execute(trx);
    expect(rows[0]?.n).toBe(requests);
  }, 5000);
}

const photo = () => noisyPng({ width: 64, height: 64, bits: 8, kind: 'gray' });

async function twoPictures(): Promise<[string, string]> {
  const ids = [await media.ingest(media.a, photo()), await media.ingest(media.a, photo())].map(
    ({ id }) => uuidOf({ id }),
  );
  const [low = '', high = ''] = ids.toSorted();
  return [low, high];
}

async function addVideo(aiGenerated = false): Promise<{ id: string; key: string }> {
  const file = randomBytes(1000);
  const sha256 = createHash('sha256').update(file).digest();
  const key = storageKey(media.a.workspaceId, sha256);
  await media.store.put(key, file, sha256);
  const { id } = await tenant((trx) =>
    trx
      .insertInto('media_assets')
      .values({
        ...{ workspace_id: media.a.workspaceId, kind: 'video', mime: 'video/mp4', bytes: 1000 },
        ...{ state: aiGenerated ? 'processing' : 'ready', ai_generated: aiGenerated },
        ...{ storage_key: key, sha256, original_name: 'Harbour walk.mov' },
        ...{ width: 180, height: 320, duration_ms: 4000 },
      })
      .returning('id')
      .executeTakeFirstOrThrow(),
  );
  return { id, key };
}

async function videoWith(pictures: readonly string[]) {
  const video = await addVideo();
  await tenant((trx) =>
    trx
      .insertInto('media_stills')
      .values(
        pictures.map((image_id, index) => ({
          ...{ workspace_id: media.a.workspaceId, image_id, video_id: video.id },
          at_ms: index * 1000,
        })),
      )
      .execute(),
  );
  return video;
}

async function markedVideo(pictures: readonly string[]) {
  const { id } = await videoWith(pictures);
  const path = `media/${encodePublicId('media', id)}/ai-generated`;
  return async () => {
    expect((await media.call(media.a, 'POST', path, { key: randomUUID() })).status).toBe(200);
  };
}

async function videoUploadedAgain(pictures: readonly string[]) {
  const { key } = await videoWith(pictures);
  const { id } = await addVideo(true);
  const job = { workspaceId: media.a.workspaceId, id };
  return async () => {
    expect(await finishPutBack(media, job, key)).toBe('duplicate');
  };
}

async function photoWith(pictures: readonly string[]) {
  const bytes = photo();
  const { id } = await media.ingest(media.a, bytes);
  const brand = await media.call(media.a, 'POST', 'brands', {
    body: { name: `Saltline ${id}` },
    key: randomUUID(),
  });
  const brandId = decodePublicId('brand', ((await brand.json()) as { id: string }).id);
  if (brandId === null) throw new Error('no brand');
  await tenant((trx) =>
    trx
      .insertInto('brand_images')
      .values(
        pictures.map((media_asset_id) => ({
          ...{ workspace_id: media.a.workspaceId, media_asset_id, photo_id: uuidOf({ id }) },
          ...{ brand_id: brandId, style_version: 1, layout: 'photo', layout_version: 1 },
          ...{ format: 'square', background: 'main', texts: '{}' },
        })),
      )
      .execute(),
  );
  return { id: uuidOf({ id }), bytes };
}

async function photoUploadedAgain(pictures: readonly string[]) {
  const { bytes } = await photoWith(pictures);
  return async () => {
    await media.ingest(media.a, bytes, 'again.png', true);
  };
}

const videoOfPhoto = async (pictures: readonly string[]) =>
  await markedVideo([(await photoWith(pictures)).id]);

describe('an AI label that reaches the pictures of a medium', () => {
  it.each([
    ['set on a video', markedVideo],
    ['set on a video, for the images made of its picture,', videoOfPhoto],
    ['of a video that is uploaded again', videoUploadedAgain],
    ['of a photo that is uploaded again', photoUploadedAgain],
  ])('%s is not queued behind a delete that waits for a draft', async (_name, prepare) => {
    const [low, high] = await twoPictures();
    const label = await prepare([low, high]);
    const locked = (id: string, mode: 'update' | 'no key update') =>
      sql`select 1 from media_assets where id = ${id} for ${sql.raw(mode)}`;
    const waitingFor: Promise<unknown>[] = [];
    const start = (work: Promise<unknown>) => {
      work.catch(() => undefined);
      waitingFor.push(work);
    };
    const otherDraft = Promise.withResolvers<void>();
    await tenant(async (draft) => {
      await sql`select 1 from media_assets where id in (${low}, ${high}) order by id for key share`.execute(
        draft,
      );
      const holds = Promise.withResolvers<void>();
      start(
        tenant(async (trx) => {
          await locked(high, 'no key update').execute(trx);
          holds.resolve();
          await otherDraft.promise;
        }),
      );
      await holds.promise;
      start(tenant((trx) => locked(high, 'update').execute(trx)));
      await waiting(draft, 1);
      start(label());
      await waiting(draft, 2);
      otherDraft.resolve();
      await locked(low, 'no key update').execute(draft);
    });
    await Promise.all(waitingFor);
    const labels = await tenant((trx) =>
      trx
        .selectFrom('media_assets')
        .select('ai_generated')
        .where('id', 'in', [low, high])
        .execute(),
    );
    expect(labels).toEqual([{ ai_generated: true }, { ai_generated: true }]);
  });
});

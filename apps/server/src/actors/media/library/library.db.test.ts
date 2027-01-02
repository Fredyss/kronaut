import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { setTimeout } from 'node:timers/promises';
import { encodePublicId } from '@kronaut/core';
import type { Actor, TenantDb } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { createStaging, storageKey } from '@kronaut/media';
import { TEST_SEALING } from '@kronaut/media/testing';
import { sql } from 'kysely';
import pino from 'pino';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { expectError } from '../../../base/http/testing.ts';
import { eraseDeletedPosts } from '../../../flow/posts/draft/erase-deleted.ts';
import type { ResolvedItem } from '../../../flow/posts/draft/items.ts';
import { insertVariant } from '../../../flow/posts/draft/variants.ts';
import {
  lockStorageKeys,
  removeIfUnreferenced,
} from '../../../records/original-availability/key-lock.ts';
import { collectMedia } from '../gc.ts';
import { ingestImage, prepareImage } from '../ingest.ts';
import { workerRecorder } from '../media-audit.ts';
import { addVideo } from '../testing/clip.ts';
import {
  asUser,
  MEDIA_BASE,
  type MediaDb,
  type MediaGrant,
  startMediaDb,
  type Tenant,
  uuidOf,
} from '../testing/db.ts';
import { noisyPng } from '../testing/noisy-png.ts';
import { oneAfterAnother, sharing } from '../testing/one-after-another.ts';
import { jpegFixture, pngFixture } from '../testing.ts';
import { finishMedia, finishPutBack, StoredObjectMissing } from '../video/process-finish.ts';
import { mediaClearAiRoute, mediaListRoute, mediaUsageRoute } from './library-routes.ts';

let test: TestDatabase;
let fx: MediaDb;
let a: Tenant;
let agent: MediaGrant;

beforeAll(async () => {
  test = await startTestDatabase();
  fx = await startMediaDb(test, 'library');
  ({ a } = fx);
  agent = await fx.grant(a, ['media:read', 'media:write']);
});

afterAll(async () => {
  await fx?.stop();
  await test?.stop();
});

function list(query: string) {
  return fx.call(a, 'GET', `media?${query}`);
}

function usage(asset: { id: string }, auth = fx.auth(a)) {
  return fx.call(a, 'GET', `media/${asset.id}/usage`, { auth });
}

function clearAi(asset: { id: string }) {
  return fx.call(a, 'DELETE', `media/${asset.id}/ai-generated`);
}

function remove(asset: { id: string }) {
  return fx.call(a, 'DELETE', `media/${asset.id}`);
}

async function ingestAsAgent(data: Uint8Array) {
  const prepared = await prepareImage({ bytes: data }, async () => false);
  const actor: Actor = { kind: 'grant', id: agent.id };
  return await fx.db.withTenant(a.workspaceId, actor, async (trx) => {
    const recorder = await workerRecorder(trx, a.workspaceId, actor);
    const target = { workspaceId: a.workspaceId, aiGenerated: true, recorder };
    return await ingestImage(trx, fx.store, target, prepared);
  });
}

function tenant<T>(fn: (trx: TenantDb) => Promise<T>): Promise<T> {
  return fx.db.withTenant(a.workspaceId, asUser(a), fn);
}

async function postUsing(asset: { id: string }): Promise<string> {
  return await tenant(async (trx) => {
    const { id: postId } = await trx
      .insertInto('posts')
      .values({
        workspace_id: a.workspaceId,
        title: 'Launch',
        schedule_mode: 'unscheduled',
        origin: 'ui',
        created_by_user_id: a.userId,
      })
      .returning('id')
      .executeTakeFirstOrThrow();
    const item: ResolvedItem = {
      role: 'main',
      doc: { type: 'doc', content: [{ type: 'paragraph' }] },
      media: [{ assetId: uuidOf(asset), altText: null, coverId: null }],
      delayMinutes: null,
    };
    await insertVariant(trx, { workspaceId: a.workspaceId, postId }, true, [item]);
    return postId;
  });
}

async function deletePost(postId: string, daysAgo: number): Promise<void> {
  const { numUpdatedRows } = await tenant((trx) =>
    trx
      .updateTable('posts')
      .set({ deleted_at: sql<Date>`now() - make_interval(days => ${daysAgo})` })
      .where('id', '=', postId)
      .executeTakeFirstOrThrow(),
  );
  expect(numUpdatedRows).toBe(1n);
}

async function setColumn(asset: { id: string }, column: string, value: unknown) {
  await tenant((trx) =>
    sql`update media_assets set ${sql.ref(column)} = ${value} where id = ${uuidOf(asset)}`.execute(
      trx,
    ),
  );
}

async function keyOf(asset: { id: string }): Promise<string> {
  const row = await tenant((trx) =>
    trx
      .selectFrom('media_assets')
      .select('storage_key')
      .where('id', '=', uuidOf(asset))
      .executeTakeFirstOrThrow(),
  );
  return row.storage_key;
}

async function auditActions(asset: { id: string }): Promise<string[]> {
  const rows = await tenant((trx) =>
    trx
      .selectFrom('audit_events')
      .select('action')
      .where('resource_id', '=', uuidOf(asset))
      .orderBy('occurred_at')
      .execute(),
  );
  return rows.map((row) => row.action);
}

describe('media library', () => {
  it('refuses to delete an asset that a post uses and deletes it once unused', async () => {
    const used = await fx.ingest(a, pngFixture({ width: 6, height: 6 }));
    const unused = await fx.ingest(a, pngFixture({ width: 7, height: 7 }));
    const postId = await postUsing(used);

    const rejected = await fx.ingest(a, pngFixture({ width: 5, height: 5 }));
    await setColumn(rejected, 'state', 'rejected');
    const listed = await list('kind=image');
    expect(listed.status).toBe(200);
    const page = mediaListRoute.response.parse(await listed.json()).items;
    expect(page.map((item) => item.id)).not.toContain(rejected.id);
    expect(page.find((item) => item.id === used.id)?.previewUrl).toMatch(
      new RegExp(`^${MEDIA_BASE}/m/[0-9a-f]{64}\\?exp=`),
    );
    const counts = new Map(page.map((item) => [item.id, item.usageCount]));
    expect(counts.get(used.id)).toBe(1);
    expect(counts.get(unused.id)).toBe(0);
    const usedBy = await usage(used);
    expect(usedBy.status).toBe(200);
    expect(mediaUsageRoute.response.parse(await usedBy.json()).items).toEqual([
      {
        postId: encodePublicId('post', postId),
        title: 'Launch',
        excerpt: '',
        publishSummary: 'draft',
        scheduledAt: null,
        links: [],
      },
    ]);

    await expectError(await remove(used), 409, 'media_in_use');
    expect(await auditActions(used)).toEqual([]);

    expect((await remove(unused)).status).toBe(204);
    const after = await list('');
    const ids = mediaListRoute.response.parse(await after.json()).items.map((item) => item.id);
    expect(ids).not.toContain(unused.id);
    expect(ids).toContain(used.id);
    expect(await auditActions(unused)).toEqual(['media.deleted']);
  });

  it('deletes an asset once every post that uses it is deleted, and its file once they are erased', async () => {
    const asset = await fx.ingest(a, pngFixture({ width: 15, height: 15 }));
    const [first, second] = [await postUsing(asset), await postUsing(asset)];
    await deletePost(first, 31);
    await expectError(await remove(asset), 409, 'media_in_use');
    const usedBy = mediaUsageRoute.response.parse(await (await usage(asset)).json());
    expect(usedBy.items.map((item) => item.postId)).toEqual([encodePublicId('post', second)]);
    const listed = mediaListRoute.response.parse(await (await list('kind=image')).json());
    expect(listed.items.find((item) => item.id === asset.id)?.usageCount).toBe(1);

    await deletePost(second, 29);
    expect((await remove(asset)).status).toBe(204);

    const key = await keyOf(asset);
    const logger = pino({ level: 'silent' });
    const deps = {
      staging: createStaging(join(fx.root, '.staging'), TEST_SEALING),
      store: fx.store,
      logger,
    };
    await setColumn(asset, 'deleted_at', sql`now() - interval '31 days'`);
    await collectMedia(fx.db, deps);
    expect(await fx.store.has(key)).toBe(true);

    await deletePost(second, 31);
    await eraseDeletedPosts({ db: fx.db, logger });
    await collectMedia(fx.db, deps);
    expect(await fx.store.has(key)).toBe(false);
  });

  it('clears the AI label of a member upload but never one a grant uploaded or marked', async () => {
    const own = await fx.ingest(a, jpegFixture({ width: 8, height: 8 }), undefined, true);
    const uploaded = await ingestAsAgent(jpegFixture({ width: 9, height: 9 }));
    const marked = await fx.ingest(a, jpegFixture({ width: 10, height: 10 }));
    const marking = await fx.call(a, 'POST', `media/${marked.id}/ai-generated`, {
      auth: agent.auth,
    });
    expect(marking.status).toBe(200);
    const duplicateBytes = jpegFixture({ width: 11, height: 11 });
    const duplicated = await fx.ingest(a, duplicateBytes);
    expect((await ingestAsAgent(duplicateBytes)).id).toBe(duplicated.id);

    for (const locked of [uploaded, marked, duplicated]) {
      await expectError(await clearAi(locked), 409, 'conflict');
    }
    const cleared = await clearAi(own);
    expect(cleared.status).toBe(200);
    expect(mediaClearAiRoute.response.parse(await cleared.json()).aiGenerated).toBe(false);
    await expectError(await clearAi(own), 409, 'conflict');
    expect(await auditActions(own)).toEqual(['media.ai_marked', 'media.ai_cleared']);
  });

  it('refuses the usage list to a grant that may read media but not posts', async () => {
    const asset = await fx.ingest(a, pngFixture({ width: 13, height: 13 }));
    await expectError(await usage(asset, agent.auth), 403, 'forbidden');
  });

  it('purges only unreferenced assets deleted more than 30 days ago', async () => {
    const old = await fx.ingest(a, pngFixture({ width: 10, height: 10 }));
    const recent = await fx.ingest(a, pngFixture({ width: 11, height: 11 }));
    const used = await fx.ingest(a, pngFixture({ width: 12, height: 12 }));
    await postUsing(used);
    const thumb = randomBytes(32);
    const thumbKey = storageKey(a.workspaceId, thumb);
    const picture = new Uint8Array([1, 2, 3]);
    await fx.store.put(thumbKey, picture, createHash('sha256').update(picture).digest());
    await tenant((trx) =>
      trx
        .insertInto('media_renditions')
        .values({
          workspace_id: a.workspaceId,
          media_asset_id: uuidOf(old),
          purpose: 'thumb_768',
          transform_hash: randomBytes(32),
          storage_key: thumbKey,
          sha256: thumb,
          mime: 'image/webp',
          bytes: '3',
        })
        .execute(),
    );
    const oldKey = await keyOf(old);
    await setColumn(old, 'deleted_at', sql`now() - interval '31 days'`);
    await setColumn(used, 'deleted_at', sql`now() - interval '31 days'`);
    await setColumn(recent, 'deleted_at', sql`now() - interval '29 days'`);

    const staging = createStaging(join(fx.root, '.staging'), TEST_SEALING);
    const summary = JSON.parse(
      await collectMedia(fx.db, { staging, store: fx.store, logger: pino({ level: 'silent' }) }),
    );
    expect(summary).toEqual({
      expired: 0,
      lost: 0,
      purged: 1,
      skipped: 1,
      orphaned: 0,
      incoming: 0,
      temporary: 0,
      importsStalled: 0,
      importsDeleted: 0,
    });

    const left = await tenant((trx) =>
      trx
        .selectFrom('media_assets')
        .select('id')
        .where('id', 'in', [uuidOf(old), uuidOf(recent), uuidOf(used)])
        .execute(),
    );
    expect(left.map((row) => row.id).sort()).toEqual([uuidOf(recent), uuidOf(used)].sort());
    expect(await fx.store.has(oldKey)).toBe(false);
    expect(await fx.store.has(thumbKey)).toBe(false);
  });

  it('keeps an object whose key a re-upload references again before the delete', async () => {
    const bytes = pngFixture({ width: 14, height: 14 });
    const first = await fx.ingest(a, bytes);
    const key = await keyOf(first);
    await tenant((trx) => trx.deleteFrom('media_assets').where('id', '=', uuidOf(first)).execute());
    await fx.ingest(a, bytes);
    expect(await removeIfUnreferenced(fx.db, fx.store, a.workspaceId, key)).toBe(false);
    expect(await fx.store.has(key)).toBe(true);
  });

  it('retries the video finish when a written object is gone under the key lock', async () => {
    const id = await tenant(async (trx) => {
      const row = await trx
        .insertInto('media_assets')
        .values({
          workspace_id: a.workspaceId,
          kind: 'video',
          state: 'processing',
          storage_key: randomBytes(32).toString('hex'),
        })
        .returning('id')
        .executeTakeFirstOrThrow();
      return row.id;
    });
    const hash = randomBytes(32);
    const video = {
      key: storageKey(a.workspaceId, hash),
      sha256: hash,
      sourceSha256: hash,
      bytes: 10,
      width: 16,
      height: 9,
      durationMs: 4000,
      frameRateMilli: null,
      poster: { key: storageKey(a.workspaceId, randomBytes(32)), sha256: hash, picture: hash },
    };
    const job = { workspaceId: a.workspaceId, id };
    await expect(finishMedia(fx, job, video)).rejects.toBeInstanceOf(StoredObjectMissing);
  });
});

describe('a file that a post is being written with', () => {
  const photo = () => noisyPng({ width: 16, height: 16, bits: 8, kind: 'gray' });

  const rowOf = (trx: TenantDb, asset: { id: string }) =>
    trx.selectFrom('media_assets').select('id').where('id', '=', uuidOf(asset));

  it.each([
    ['gets another alt text', 'PATCH', '', { altText: 'Harbour' }],
    ['gets the AI label', 'POST', '/ai-generated', undefined],
    ['loses the AI label', 'DELETE', '/ai-generated', undefined],
  ] as const)('%s without waiting for the post', async (_name, method, path, body) => {
    const asset = await fx.ingest(a, photo(), undefined, method === 'DELETE');
    const status = await tenant(async (post) => {
      await rowOf(post, asset).forKeyShare().execute();
      const request = fx.call(a, method, `media/${asset.id}${path}`, {
        key: randomUUID(),
        ...(body === undefined ? {} : { body }),
      });
      return await Promise.race([request.then((response) => response.status), setTimeout(5_000)]);
    });
    expect(status).toBe(200);
  });

  it('is deleted by one request at a time, which has its key before its row', async () => {
    const asset = await fx.ingest(a, photo());
    const key = await keyOf(asset);
    const [removed] = await tenant(async (other) => {
      await lockStorageKeys(other, [key]);
      const request = remove(asset);
      await vi.waitFor(async () => {
        const { rows } = await sql`select 1 from pg_locks where not granted`.execute(other);
        expect(rows).toHaveLength(1);
      }, 5000);
      expect(await rowOf(other, asset).forUpdate().skipLocked().execute()).toHaveLength(1);
      return [request];
    });
    expect((await removed)?.status).toBe(204);
  });

  it('can be a video that is uploaded again while a delete of it waits', async () => {
    const video = await addVideo(fx, Buffer.from('a clip'));
    const key = await keyOf({ id: video });
    const { id } = await tenant((trx) =>
      trx
        .insertInto('media_assets')
        .values({
          ...{ workspace_id: a.workspaceId, kind: 'video', state: 'processing' },
          storage_key: randomBytes(32).toString('hex'),
        })
        .returning('id')
        .executeTakeFirstOrThrow(),
    );
    const media = [video, encodePublicId('media', id)].map((mediaId) => ({ mediaId }));
    const body = { items: [{ doc: { type: 'doc', content: [{ type: 'paragraph' }] }, media }] };
    const outcomes = await oneAfterAnother<string | number>(fx, sharing(uuidOf({ id: video })), [
      async () => (await remove({ id: video })).status,
      () => finishPutBack(fx, { workspaceId: a.workspaceId, id }, key),
      async () => (await fx.call(a, 'POST', 'posts', { key: randomUUID(), body })).status,
    ]);
    // The post is refused, because the upload isn't ready, but it has both files until then.
    expect(outcomes).toEqual([204, 'duplicate', 422]);
  });
});

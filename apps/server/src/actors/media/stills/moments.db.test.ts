import { spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { stat, truncate, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { setTimeout } from 'node:timers/promises';
import { encodePublicId } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { readObject } from '@kronaut/media';
import { putBytes } from '@kronaut/media/testing';
import { sql } from 'kysely';
import pino from 'pino';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { RequestContext } from '../../../base/http/request.ts';
import { doc } from '../../../flow/posts/testing.ts';
import { lockStorageKeys } from '../../../records/original-availability/key-lock.ts';
import { holdOriginals } from '../../../records/original-availability/original.ts';
import { addVideo, makeClip } from '../testing/clip.ts';
import { asUser, type MediaDb, startMediaDb, uuidOf } from '../testing/db.ts';
import { createStills } from './stills.ts';

const hasFfmpeg = spawnSync('ffmpeg', ['-version']).status === 0;

let database: TestDatabase;
let media: MediaDb;
let file: Buffer;

beforeAll(async () => {
  if (!hasFfmpeg) return;
  database = await startTestDatabase();
  media = await startMediaDb(database, 'moments');
  file = await makeClip();
});

afterAll(async () => {
  await media?.stop();
  await database?.stop();
});

function context(logger: object = pino({ level: 'silent' })) {
  const { workspaceId } = media.a;
  const tenant = <T>(fn: (trx: TenantDb) => Promise<T>) =>
    media.db.withTenant(workspaceId, asUser(media.a), fn);
  const caller = { principal: { kind: 'user', userId: media.a.userId }, via: null };
  const ignore = () => undefined;
  const parts = {
    ...caller,
    logger,
    requestId: 'req',
    authorize: ignore,
    onRollback: ignore,
    tenant,
  };
  return { ctx: parts as unknown as RequestContext, tenant };
}

function waiting(trx: TenantDb, requests: number) {
  return vi.waitFor(async () => {
    const { rows } = await sql<{ n: number }>`
      select count(distinct pid)::int as n from pg_locks where not granted
    `.execute(trx);
    expect(rows[0]?.n).toBe(requests);
  }, 5000);
}

async function saveMoments(moments: readonly { videoId: string; atMs: number }[]) {
  const { ctx, tenant } = context();
  const stills = createStills({ db: media.db, store: media.store });
  const taken = await stills.take(ctx, media.a.workspaceId, moments);
  return () =>
    tenant(async (trx) => {
      const held = await taken.hold(trx);
      const ids: string[] = [];
      for (const moment of moments) {
        const saved = await held.save(moment);
        if ('id' in saved) ids.push(saved.id);
      }
      return ids;
    });
}

// Sets the AI label of a video while a draft is being saved, which starts after the video is locked and before its
// pictures are.
async function labelDuring<T>(videoId: string, save: () => Promise<T>): Promise<T> {
  const { tenant } = context();
  let saving: Promise<T> | undefined;
  await tenant(async (trx) => {
    const { workspaceId } = media.a;
    const video = sql`workspace_id = ${workspaceId} and id = ${videoId}`;
    await sql`select id from media_assets where ${video} for update`.execute(trx);
    saving = save();
    saving.catch(() => undefined);
    await waiting(trx, 1);
    await sql`update media_assets set ai_generated = true where ${video}`.execute(trx);
  });
  if (saving === undefined) throw new Error('nothing was saved');
  return await saving;
}

async function twoVideosWithOnePicture(atMs: number) {
  const [first, second] = [await addVideo(media, file), await addVideo(media, file)];
  const items = [{ doc: doc('First'), media: [{ mediaId: first, cover: { atMs } }] }];
  const made = await media.call(media.a, 'POST', 'posts', { body: { items }, key: randomUUID() });
  expect(made.status).toBe(201);
  return { first, second };
}

describe.skipIf(!hasFfmpeg)('taking the moments of a draft', () => {
  it('has a time limit for all moments of a request together', async () => {
    const clip = uuidOf({ id: await addVideo(media, file) });
    const { workspaceId } = media.a;
    const { ctx, tenant } = context();
    const stills = createStills({ db: media.db, store: media.store, allMs: 0 });
    const moments = [0, 1000].map((atMs) => ({ videoId: clip, atMs }));
    const taken = await stills.take(ctx, workspaceId, moments);
    const saved = await tenant(async (trx) => {
      const held = await taken.hold(trx);
      return await Promise.all(moments.map((one) => held.save(one)));
    });
    expect(saved).toEqual([{ code: 'moment_too_slow' }, { code: 'moment_too_slow' }]);
  });

  it.each([
    ['is missing', 'no-ffmpeg'],
    ['takes no picture', 'broken-ffmpeg'],
  ])('is refused with a name for it, and logged, when the tool %s', async (_name, tool) => {
    await writeFile(join(media.root, 'broken-ffmpeg'), '#!/bin/sh\nexit 1\n', { mode: 0o755 });
    const clip = uuidOf({ id: await addVideo(media, file) });
    const { workspaceId } = media.a;
    const error = vi.fn();
    const { ctx, tenant } = context({ error });
    const tools = { ffmpeg: join(media.root, tool) };
    const stills = createStills({ db: media.db, store: media.store, tools });
    const moment = { videoId: clip, atMs: 0 };
    const taken = await stills.take(ctx, workspaceId, [moment]);
    expect(await tenant(async (trx) => (await taken.hold(trx)).save(moment))).toEqual({
      code: 'moment_unreadable',
    });
    expect(error).toHaveBeenCalledOnce();
  });

  type Change = (key: string, own: Uint8Array) => Promise<void>;

  const cutShort: Change = async (key, own) => {
    await putBytes(media.store, key, own);
    const path = join(media.root, key.slice(0, 2), key);
    await truncate(path, (await stat(path)).size - 1);
  };

  it.each([
    ['is missing', false, async () => undefined, 'media_damaged'],
    [
      'is another video',
      true,
      (key, own) => putBytes(media.store, key, own.subarray(1)),
      'media_damaged',
    ],
    ['was changed on the disk', false, cutShort, 'media_damaged'],
    ['is good again', true, (key, own) => putBytes(media.store, key, own), undefined],
  ] satisfies [string, boolean, Change, string | undefined][])(
    'names a file of the video that %s',
    async (_name, marked, change: Change, code) => {
      const clip = uuidOf({ id: await addVideo(media, file) });
      const { ctx, tenant } = context();
      const { workspaceId } = media.a;
      const {
        storage_key: key,
        sha256,
        bytes,
      } = await tenant((trx) =>
        trx
          .updateTable('media_assets')
          .set({ damaged_at: marked ? new Date() : null })
          .where('id', '=', clip)
          .returning(['storage_key', 'sha256', 'bytes'])
          .executeTakeFirstOrThrow(),
      );
      if (sha256 === null) throw new Error('the video has no hash');
      const own = await readObject(media.store, key, { sha256, bytes: Number(bytes) });
      await media.store.delete(key);
      await change(key, own);
      const stills = createStills({ db: media.db, store: media.store });
      const moment = { videoId: clip, atMs: 1100 };
      const taken = await stills.take(ctx, workspaceId, [moment]);
      const saved = await tenant(async (trx) => (await taken.hold(trx)).save(moment));
      expect(saved).toEqual(code === undefined ? { id: expect.any(String) } : { code });
      const row = await tenant((trx) =>
        trx
          .selectFrom('media_assets')
          .select('damaged_at')
          .where('id', '=', clip)
          .executeTakeFirst(),
      );
      expect(row?.damaged_at === null).toBe(code === undefined);
    },
  );

  it('lets two drafts save the same moments in opposite order', async () => {
    const clip = uuidOf({ id: await addVideo(media, file) });
    const { ctx, tenant } = context();
    const moments = [500, 1500].map((atMs) => ({ videoId: clip, atMs }));
    const stills = createStills({ db: media.db, store: media.store });
    const save = async (order: typeof moments) => {
      const taken = await stills.take(ctx, media.a.workspaceId, order);
      return () =>
        tenant(async (trx) => {
          const held = await taken.hold(trx);
          const saved = [];
          for (const moment of order) {
            saved.push(await held.save(moment));
            await setTimeout(200);
          }
          return saved;
        });
    };
    const there = await save(moments);
    const back = await save(moments.toReversed());
    const [one, other] = await Promise.all([there(), back()]);
    expect(one).toEqual([{ id: expect.any(String) }, { id: expect.any(String) }]);
    expect(other).toEqual(one.toReversed());
  });

  it('can be saved while a video with the same picture gets an AI label', async () => {
    const { first, second } = await twoVideosWithOnePicture(2300);
    const { ctx, tenant } = context();
    const stills = createStills({ db: media.db, store: media.store });
    const moments = [second, first].map((id) => ({ videoId: uuidOf({ id }), atMs: 2300 }));
    const taken = await stills.take(ctx, media.a.workspaceId, moments);
    const saved = await labelDuring(uuidOf({ id: first }), () =>
      tenant(async (trx) => {
        const held = await taken.hold(trx);
        const pictures = [];
        for (const moment of moments) pictures.push(await held.save(moment));
        return pictures;
      }),
    );
    expect(saved).toEqual([{ id: expect.any(String) }, { id: expect.any(String) }]);
  });

  it.each([
    ['in one order', [1700, 1900]],
    ['in the other', [2500, 2100]],
  ])(
    'can be saved while a video outside the draft with the same pictures gets an AI label, %s',
    async (_name, times) => {
      const [outside, one, other] = [
        uuidOf({ id: await addVideo(media, file) }),
        uuidOf({ id: await addVideo(media, file) }),
        uuidOf({ id: await addVideo(media, file) }),
      ];
      const { ctx, tenant } = context();
      const { workspaceId } = media.a;
      const stills = createStills({ db: media.db, store: media.store });
      const both = times.toSorted().map((atMs) => ({ videoId: outside, atMs }));
      const there = await stills.take(ctx, workspaceId, both);
      await tenant(async (trx) => {
        const held = await there.hold(trx);
        for (const moment of both) await held.save(moment);
      });
      const moments = times.map((atMs, index) => ({ videoId: index === 0 ? one : other, atMs }));
      const taken = await stills.take(ctx, workspaceId, moments);
      let label: Promise<unknown> = Promise.resolve();
      const saved = await tenant(async (trx) => {
        const [first, second] = moments;
        if (first === undefined || second === undefined) throw new Error('two moments');
        const held = await taken.hold(trx);
        const before = await held.save(first);
        label = tenant((labelling) =>
          sql`update media_assets set ai_generated = true where id = ${outside}`.execute(labelling),
        );
        label.catch(() => undefined);
        await waiting(trx, 1);
        return [before, await held.save(second)];
      });
      await label;
      const ids = saved.map((picture) => ('id' in picture ? picture.id : ''));
      const labels = await tenant((trx) =>
        trx.selectFrom('media_assets').select('ai_generated').where('id', 'in', ids).execute(),
      );
      expect(labels).toEqual([{ ai_generated: true }, { ai_generated: true }]);
    },
  );

  it('and the label of another video take the pictures they share in the same order', async () => {
    const [older, outside, one, other] = [
      uuidOf({ id: await addVideo(media, file) }),
      uuidOf({ id: await addVideo(media, file) }),
      uuidOf({ id: await addVideo(media, file) }),
      uuidOf({ id: await addVideo(media, file) }),
    ];
    const { tenant } = context();
    const at = (videoId: string) => [3300, 3500].map((atMs) => ({ videoId, atMs }));
    const pictures = await (await saveMoments(at(older)))();
    await (await saveMoments(at(outside)))();
    const lowest = pictures.toSorted()[0];
    const draft = await saveMoments([
      { videoId: one, atMs: 3300 },
      { videoId: other, atMs: 3500 },
    ]);
    // Moves its row behind the other picture's, so that a label without an order would take that one first.
    const lowestRow = sql`update media_assets set updated_at = now() where id = ${lowest}`;
    await tenant((trx) => lowestRow.execute(trx));
    let both: Promise<unknown[]> = Promise.resolve([]);
    await tenant(async (trx) => {
      await sql`select 1 from media_assets where id = ${lowest} for no key update`.execute(trx);
      const saving = draft();
      saving.catch(() => undefined);
      await waiting(trx, 1);
      const labelling = tenant(async (label) => {
        await sql`set local enable_indexscan = off`.execute(label);
        await sql`set local enable_bitmapscan = off`.execute(label);
        await sql`update media_assets set ai_generated = true where id = ${outside}`.execute(label);
      });
      both = Promise.all([saving, labelling]);
      both.catch(() => undefined);
      await waiting(trx, 2);
    });
    expect((await both)[0]).toEqual(pictures);
    const labels = await tenant((trx) =>
      trx.selectFrom('media_assets').select('ai_generated').where('id', 'in', pictures).execute(),
    );
    expect(labels).toEqual([{ ai_generated: true }, { ai_generated: true }]);
  });

  it('holds a library image picked as a cover before it takes the picture of a moment', async () => {
    const [older, one, other] = [
      await addVideo(media, file),
      await addVideo(media, file),
      await addVideo(media, file),
    ];
    const [image, still] = await (
      await saveMoments([
        { videoId: uuidOf({ id: older }), atMs: 3700 },
        { videoId: uuidOf({ id: older }), atMs: 3900 },
      ])
    )();
    if (image === undefined || still === undefined) throw new Error('two pictures');
    const { tenant } = context();
    let saving: Promise<Response> | undefined;
    await tenant(async (trx) => {
      await sql`select 1 from media_assets where id = ${image} for update`.execute(trx);
      const items = [
        {
          doc: doc('Main'),
          media: [
            { mediaId: one, cover: { atMs: 3900 } },
            { mediaId: other, cover: { mediaId: encodePublicId('media', image) } },
          ],
        },
      ];
      saving = media.call(media.a, 'POST', 'posts', { body: { items }, key: randomUUID() });
      await waiting(trx, 1);
      await sql`select 1 from media_assets where id = ${still} for update`.execute(trx);
    });
    expect((await saving)?.status).toBe(201);
  });

  function draftOf(videoId: string, atMs: number) {
    const items = [{ doc: doc('Main'), media: [{ mediaId: videoId, cover: { atMs } }] }];
    return media.call(media.a, 'POST', 'posts', { body: { items }, key: randomUUID() });
  }

  it('locks its video together with one whose wait it ends, in the order of the ids', async () => {
    const [early = '', late = ''] = [await addVideo(media, file), await addVideo(media, file)].sort(
      (a, b) => (uuidOf({ id: a }) < uuidOf({ id: b }) ? -1 : 1),
    );
    const { tenant } = context();
    const row = (id: string) => sql`from media_assets where id = ${uuidOf({ id })}`;
    await tenant((trx) =>
      sql`update media_assets set free_since = now() where id = ${uuidOf({ id: late })}`.execute(
        trx,
      ),
    );
    let saving: Promise<Response> | undefined;
    await tenant(async (trx) => {
      await sql`select ${row(late)} for no key update`.execute(trx);
      const items = [
        { doc: doc('Main'), media: [{ mediaId: early, cover: { atMs: 1700 } }] },
        { doc: doc('Reply'), media: [{ mediaId: late }] },
      ];
      saving = media.call(media.a, 'POST', 'posts', { body: { items }, key: randomUUID() });
      await waiting(trx, 1);
      const free = await sql`select ${row(early)} for no key update skip locked`.execute(trx);
      expect(free.rows).toHaveLength(0);
    });
    expect((await saving)?.status).toBe(201);
  });

  it('waits for an upload of the same picture before it holds any medium', async () => {
    const [older, clip] = [await addVideo(media, file), await addVideo(media, file)];
    const [picture = ''] = await (
      await saveMoments([{ videoId: uuidOf({ id: older }), atMs: 1100 }])
    )();
    const ids = [uuidOf({ id: clip }), picture];
    const { tenant } = context();
    let saving: Promise<Response> | undefined;
    await tenant(async (trx) => {
      const { storage_key } = await trx
        .selectFrom('media_assets')
        .select('storage_key')
        .where('id', '=', picture)
        .executeTakeFirstOrThrow();
      await lockStorageKeys(trx, [storage_key]);
      saving = draftOf(clip, 1100);
      await waiting(trx, 1);
      const rows = trx.selectFrom('media_assets').select('id').where('id', 'in', ids);
      expect(await rows.forUpdate().noWait().execute()).toHaveLength(2);
    });
    expect((await saving)?.status).toBe(201);
  });

  it('is not queued behind a delete of the same picture that waits for another draft', async () => {
    const [older, clip] = [await addVideo(media, file), await addVideo(media, file)];
    const [picture = ''] = await (
      await saveMoments([{ videoId: uuidOf({ id: older }), atMs: 1300 }])
    )();
    const { ctx, tenant } = context();
    const row = sql`select 1 from media_assets where id = ${picture}`;
    const labelled = Promise.withResolvers<void>();
    const over = Promise.withResolvers<void>();
    let deleting: Promise<unknown> = Promise.resolve();
    const outcome = await tenant(async (trx) => {
      await holdOriginals(trx, media.a.workspaceId, [picture]);
      const label = ctx.tenant(async (other) => {
        await sql`${row} for no key update`.execute(other);
        labelled.resolve();
        await over.promise;
      });
      await labelled.promise;
      deleting = ctx.tenant((other) => sql`${row} for update`.execute(other));
      await waiting(trx, 1);
      const saving = draftOf(clip, 1300).then(({ status }) => status);
      await waiting(trx, 2);
      over.resolve();
      await label;
      return await Promise.race([saving, setTimeout(5_000, 'waited')]);
    });
    await deleting;
    expect(outcome).toBe(201);
  });

  it.each(['POST', 'PATCH'] as const)(
    'can be saved while a video in a later part gets an AI label (%s)',
    async (method) => {
      const atMs = method === 'POST' ? 2700 : 3100;
      const { first, second } = await twoVideosWithOnePicture(atMs);
      const send = (path: string, how: 'POST' | 'PATCH', body: object) =>
        media.call(media.a, how, path, { body, key: randomUUID() });
      const made = await send('posts', 'POST', { items: [{ doc: doc('Old') }] });
      const old = (await made.json()) as { id: string; version: number };
      const items = [
        { doc: doc('Main'), media: [{ mediaId: second, cover: { atMs } }] },
        { doc: doc('Reply'), media: [{ mediaId: first }] },
      ];
      const response = await labelDuring(uuidOf({ id: first }), () =>
        method === 'POST'
          ? send('posts', method, { items })
          : send(`posts/${old.id}`, method, { items, expectedVersion: old.version }),
      );
      expect(response.status).toBe(method === 'POST' ? 201 : 200);
    },
  );
});

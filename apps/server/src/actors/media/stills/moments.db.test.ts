import { spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { setTimeout } from 'node:timers/promises';
import type { TenantDb } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import pino from 'pino';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { RequestContext } from '../../../base/http/request.ts';
import { doc } from '../../../flow/posts/testing.ts';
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
    await vi.waitFor(async () => {
      const { rows } = await sql<{ n: number }>`
        select count(*)::int as n from pg_locks where locktype = 'transactionid' and not granted
      `.execute(trx);
      expect(rows[0]?.n).toBe(1);
    }, 5000);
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
    const saved = await tenant((trx) => Promise.all(moments.map((one) => taken.save(trx, one))));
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
    expect(await tenant((trx) => taken.save(trx, moment))).toEqual({
      code: 'moment_unreadable',
    });
    expect(error).toHaveBeenCalledOnce();
  });

  it('lets two drafts save the same moments in opposite order', async () => {
    const clip = uuidOf({ id: await addVideo(media, file) });
    const { ctx, tenant } = context();
    const moments = [500, 1500].map((atMs) => ({ videoId: clip, atMs }));
    const stills = createStills({ db: media.db, store: media.store });
    const save = async (order: typeof moments) => {
      const taken = await stills.take(ctx, media.a.workspaceId, order);
      return () =>
        tenant(async (trx) => {
          const saved = [];
          for (const moment of order) {
            saved.push(await taken.save(trx, moment));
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
        const pictures = [];
        for (const moment of moments) pictures.push(await taken.save(trx, moment));
        return pictures;
      }),
    );
    expect(saved).toEqual([{ id: expect.any(String) }, { id: expect.any(String) }]);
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

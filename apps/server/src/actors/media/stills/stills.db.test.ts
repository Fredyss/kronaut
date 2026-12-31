import { spawnSync } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { encodePublicId } from '@kronaut/core';
import { createDatabase, type Database, type TenantDb } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { storageKey } from '@kronaut/media';
import { sql } from 'kysely';
import pino from 'pino';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { RequestContext } from '../../../base/http/request.ts';
import { type Auth, openTransactions } from '../../../base/http/testing.ts';
import { doc } from '../../../flow/posts/testing.ts';
import type { MediaAssetDto } from '../dto.ts';
import { collectMedia } from '../gc.ts';
import { asUser, type MediaDb, stagingUnder, startMediaDb, uuidOf } from '../testing/db.ts';
import { pngFixture } from '../testing.ts';
import { createStills } from './stills.ts';

const hasFfmpeg = spawnSync('ffmpeg', ['-version']).status === 0;
const DURATION_MS = 4000;

let database: TestDatabase;
let owner: Database;
let media: MediaDb;
let file: Buffer;

interface Cover {
  readonly mediaId: string;
  readonly atMs: number | null;
}

interface Post {
  readonly id: string;
  readonly version: number;
  readonly items: readonly { readonly media: readonly { readonly cover: Cover | null }[] }[];
}

beforeAll(async () => {
  if (!hasFfmpeg) return;
  database = await startTestDatabase();
  owner = createDatabase({ connectionString: database.ownerUrl });
  media = await startMediaDb(database, 'stills');
  const dir = await mkdtemp(join(tmpdir(), 'kronaut-stills-'));
  const path = join(dir, 'clip.mp4');
  const source = `testsrc2=size=180x320:rate=30:duration=${DURATION_MS / 1000}`;
  const made = spawnSync('ffmpeg', ['-f', 'lavfi', '-i', source, '-pix_fmt', 'yuv420p', path]);
  if (made.status !== 0) throw new Error(made.stderr.toString());
  file = await readFile(path);
  await rm(dir, { recursive: true, force: true });
});

afterAll(async () => {
  await media?.stop();
  await owner?.destroy();
  await database?.stop();
});

// Bytes after the end of an MP4 change nothing in it, so each test has a video of its own.
async function video({ aiGenerated = false, broken = false } = {}): Promise<string> {
  const { workspaceId } = media.a;
  const bytes = broken ? Buffer.from(randomUUID()) : Buffer.concat([file, freeBox()]);
  const sha256 = createHash('sha256').update(bytes).digest();
  const key = storageKey(workspaceId, sha256);
  await media.store.put(key, bytes, sha256);
  const { id } = await media.db.withTenant(workspaceId, asUser(media.a), (trx) =>
    trx
      .insertInto('media_assets')
      .values({
        workspace_id: workspaceId,
        kind: 'video',
        state: 'ready',
        storage_key: key,
        sha256,
        mime: 'video/mp4',
        bytes: bytes.byteLength,
        width: 180,
        height: 320,
        duration_ms: DURATION_MS,
        original_name: 'Harbour walk.mov',
        ai_generated: aiGenerated,
      })
      .returning('id')
      .executeTakeFirstOrThrow(),
  );
  return encodePublicId('media', id);
}

function freeBox(): Buffer {
  const box = Buffer.concat([Buffer.alloc(4), Buffer.from('free'), Buffer.from(randomUUID())]);
  box.writeUInt32BE(box.byteLength, 0);
  return box;
}

const body = (mediaId: string, cover?: unknown) => ({
  items: [{ doc: doc('Harbour'), media: [{ mediaId, ...(cover === undefined ? {} : { cover }) }] }],
});

async function draft(mediaId: string, cover: unknown, auth?: Auth): Promise<Post> {
  const response = await send('POST', 'posts', body(mediaId, cover), auth);
  expect(response.status).toBe(201);
  return (await response.json()) as Post;
}

function send(method: 'POST' | 'PATCH', path: string, content: unknown, auth?: Auth) {
  const as = auth === undefined ? {} : { auth };
  return media.call(media.a, method, path, { body: content, key: randomUUID(), ...as });
}

async function refusal(response: Response) {
  const { error } = (await response.json()) as { error: { code: string; details?: unknown[] } };
  return { status: response.status, code: error.code, details: error.details };
}

const coverOf = (post: Post) => post.items[0]?.media[0]?.cover ?? null;

async function asset(id: string): Promise<MediaAssetDto & { aiGenerated: boolean }> {
  const response = await media.call(media.a, 'GET', `media/${id}`);
  expect(response.status).toBe(200);
  return (await response.json()) as MediaAssetDto;
}

const SILENT = pino({ level: 'silent' });

async function storedFiles(): Promise<string[]> {
  const entries = await readdir(media.root, { recursive: true, withFileTypes: true });
  return entries.flatMap((entry) => (entry.isFile() ? [entry.name] : [])).sort();
}

function countOf(table: 'media_assets' | 'posts') {
  return owner.withActor({ kind: 'cli' }, async (trx) => {
    const row = await trx
      .selectFrom(table)
      .select((eb) => eb.fn.countAll<string>().as('n'))
      .executeTakeFirstOrThrow();
    return Number(row.n);
  });
}

describe.skipIf(!hasFfmpeg)('a moment of a video as its cover', () => {
  it('becomes a picture in the library and keeps its time', async () => {
    const clip = await video();
    const cover = coverOf(await draft(clip, { atMs: 1500 }));
    expect(cover).toMatchObject({ atMs: 1500 });
    expect(await asset(cover?.mediaId ?? '')).toMatchObject({
      kind: 'image',
      mime: 'image/jpeg',
      width: 180,
      height: 320,
      aiGenerated: false,
    });
    const names = await owner.withActor({ kind: 'cli' }, (trx) =>
      trx
        .selectFrom('media_assets')
        .select('original_name')
        .where('id', '=', uuidOf({ id: cover?.mediaId ?? '' }))
        .execute(),
    );
    expect(names).toEqual([{ original_name: 'Harbour walk 1.5s.jpg' }]);
  });

  it('takes the last frame at the very end', async () => {
    const cover = coverOf(await draft(await video(), { atMs: DURATION_MS }));
    expect(cover).toMatchObject({ atMs: DURATION_MS });
  });

  it('is the same picture for the same moment', async () => {
    const clip = await video();
    const first = coverOf(await draft(clip, { atMs: 700 }));
    expect(coverOf(await draft(clip, { atMs: 700 }))).toEqual(first);
    expect(coverOf(await draft(clip, { atMs: 2700 }))?.mediaId).not.toBe(first?.mediaId);
  });

  it('keeps the time when the picture is sent back, whatever time comes with it', async () => {
    const clip = await video();
    const post = await draft(clip, { atMs: 900 });
    const cover = coverOf(post);
    const response = await send('PATCH', `posts/${post.id}`, {
      expectedVersion: post.version,
      ...body(clip, { mediaId: cover?.mediaId, atMs: 3000 }),
    });
    expect(response.status).toBe(200);
    expect(coverOf((await response.json()) as Post)).toEqual(cover);
  });

  it('can be set and cleared with an edit', async () => {
    const clip = await video();
    const post = await draft(clip, null);
    expect(coverOf(post)).toBeNull();
    const edit = async (version: number, cover: unknown) => {
      const content = { expectedVersion: version, ...body(clip, cover) };
      const response = await send('PATCH', `posts/${post.id}`, content);
      expect(response.status).toBe(200);
      return (await response.json()) as Post;
    };
    const set = await edit(post.version, { atMs: 1200 });
    expect(coverOf(set)).toMatchObject({ atMs: 1200 });
    expect(coverOf(await edit(set.version, null))).toBeNull();
  });

  it('has no time for another video', async () => {
    const cover = coverOf(await draft(await video(), { atMs: 1000 }));
    const other = coverOf(await draft(await video(), { mediaId: cover?.mediaId }));
    expect(other).toEqual({ mediaId: cover?.mediaId, atMs: null });
  });

  it("has the video's AI label, also one that is set later", async () => {
    const labelled = coverOf(await draft(await video({ aiGenerated: true }), { atMs: 3100 }));
    expect((await asset(labelled?.mediaId ?? '')).aiGenerated).toBe(true);

    const clip = await video();
    const cover = coverOf(await draft(clip, { atMs: 3400 }));
    expect((await asset(cover?.mediaId ?? '')).aiGenerated).toBe(false);
    expect((await send('POST', `media/${clip}/ai-generated`, {})).status).toBe(200);
    expect((await asset(cover?.mediaId ?? '')).aiGenerated).toBe(true);
  });

  it("can't be taken from a video whose file was cleared, and the cover it has stays", async () => {
    const clip = await video();
    const post = await draft(clip, { atMs: 1200 });
    const before = coverOf(post);
    await media.db.withTenant(media.a.workspaceId, asUser(media.a), (trx) =>
      trx
        .updateTable('media_assets')
        .set({ original_purged_at: new Date() })
        .where('id', '=', uuidOf({ id: clip }))
        .execute(),
    );
    const edit = (cover: unknown) =>
      send('PATCH', `posts/${post.id}`, { expectedVersion: post.version, ...body(clip, cover) });
    expect(await refusal(await edit({ atMs: 1300 }))).toEqual({
      status: 422,
      code: 'unprocessable',
      details: [{ path: 'body.items.0.media.0.cover.atMs', code: 'media_cleared' }],
    });
    const kept = await edit({ mediaId: before?.mediaId });
    expect(kept.status).toBe(200);
    expect(coverOf((await kept.json()) as Post)).toEqual(before);
  });

  it('needs the right to add media for the whole workspace, but a picture does not', async () => {
    const clip = await video();
    const { auth } = await media.grant(media.a, ['posts:read', 'posts:draft', 'media:read']);
    const before = await countOf('media_assets');
    expect(await refusal(await send('POST', 'posts', body(clip, { atMs: 1 }), auth))).toMatchObject(
      {
        status: 403,
      },
    );
    expect(await countOf('media_assets')).toBe(before);
    const picture = await media.ingest(media.a, pngFixture({ width: 9, height: 16 }));
    const post = await draft(clip, { mediaId: picture.id }, auth);
    expect(coverOf(post)).toEqual({ mediaId: picture.id, atMs: null });
  });

  it('adds nothing to the library when the draft is refused', async () => {
    const clip = await video();
    const post = await draft(clip, null);
    const before = [await countOf('media_assets'), await storedFiles()];
    const content = { ...body(clip, { atMs: 1 }), variants: [{ items: [{ doc: doc('unused') }] }] };
    expect((await send('POST', 'posts', content)).status).toBe(422);
    const [main] = body(clip, { atMs: 2 }).items;
    const reply = { doc: doc('reply'), media: [{ mediaId: 'media_unknown' }] };
    const edit = { expectedVersion: post.version, items: [main, reply] };
    expect((await send('PATCH', `posts/${post.id}`, edit)).status).toBe(422);
    expect([await countOf('media_assets'), await storedFiles()]).toEqual(before);
  });

  it('still says why the draft is refused when its picture can not be removed', async () => {
    const spy = vi.spyOn(media.store, 'delete').mockRejectedValue(new Error('disk is gone'));
    const content = {
      ...body(await video(), { atMs: 1 }),
      variants: [{ items: [{ doc: doc('unused') }] }],
    };
    try {
      expect((await send('POST', 'posts', content)).status).toBe(422);
      expect(spy).toHaveBeenCalledOnce();
    } finally {
      const left = spy.mock.calls.map(([key]) => key);
      spy.mockRestore();
      for (const key of left) await media.store.delete(key);
    }
  });

  it('keeps the file of a picture that is there already when the draft is refused', async () => {
    const clip = await video();
    await draft(clip, { atMs: 600 });
    const before = await storedFiles();
    const content = {
      ...body(clip, { atMs: 600 }),
      variants: [{ items: [{ doc: doc('unused') }] }],
    };
    expect((await send('POST', 'posts', content)).status).toBe(422);
    expect(await storedFiles()).toEqual(before);
  });

  // Ends or narrows the key while its picture is being taken.
  async function whileTaking(change: (grantId: string) => Promise<unknown>) {
    const clip = await video();
    const { id, auth } = await media.grant(media.a, [
      'posts:read',
      'posts:draft',
      'media:read',
      'media:write',
    ]);
    const before = [await countOf('media_assets'), await countOf('posts')];
    const { withFile } = media.store;
    const spy = vi.spyOn(media.store, 'withFile').mockImplementation(async (key, use) => {
      await change(id);
      return await withFile(key, use);
    });
    try {
      const answer = await refusal(await send('POST', 'posts', body(clip, { atMs: 1 }), auth));
      expect([await countOf('media_assets'), await countOf('posts')]).toEqual(before);
      return answer;
    } finally {
      spy.mockRestore();
    }
  }

  const onGrant = (set: { revoked_at: Date } | { scopes: string[] }) => (id: string) =>
    owner.withActor({ kind: 'cli' }, (trx) =>
      trx.updateTable('access_grants').set(set).where('id', '=', id).execute(),
    );

  it('saves nothing for a key that is revoked while the picture is taken', async () => {
    expect(await whileTaking(onGrant({ revoked_at: new Date() }))).toMatchObject({ status: 401 });
  });

  it.each([
    ['write drafts', ['posts:read', 'media:write']],
    ['add media', ['posts:read', 'posts:draft']],
  ])('saves nothing for a key that may no longer %s by then', async (_, scopes) => {
    expect(await whileTaking(onGrant({ scopes }))).toMatchObject({ status: 403 });
  });

  it("can't be another workspace's picture or a moment of its video", async () => {
    const clip = await video();
    const theirs = await media.ingest(media.b, pngFixture({ width: 18, height: 32 }));
    expect(await refusal(await send('POST', 'posts', body(clip, { mediaId: theirs.id })))).toEqual({
      status: 422,
      code: 'unprocessable',
      details: [{ path: 'body.items.0.media.0.cover.mediaId', code: 'not_found' }],
    });
    const spy = vi.spyOn(media.store, 'withFile');
    const path = 'posts';
    const response = await media.call(media.b, 'POST', path, {
      body: body(clip, { atMs: 1 }),
      key: randomUUID(),
    });
    expect(await refusal(response)).toMatchObject({
      status: 422,
      details: [{ path: 'body.items.0.media.0.mediaId', code: 'not_found' }],
    });
    expect(spy).not.toHaveBeenCalled();
    spy.mockRestore();
  });

  it('is kept while only a deleted post uses it', async () => {
    const post = await draft(await video(), { atMs: 1700 });
    const cover = uuidOf({ id: coverOf(post)?.mediaId ?? '' });
    await owner.withActor({ kind: 'cli' }, async (trx) => {
      await sql`update posts set deleted_at = now()`.execute(trx);
      await sql`update media_assets set deleted_at = now() - interval '31 days' where id = ${cover}`.execute(
        trx,
      );
    });
    const before = await storedFiles();
    const staging = stagingUnder(media.root);
    await collectMedia(media.db, { staging, store: media.store, logger: SILENT });
    expect(await storedFiles()).toEqual(before);
  });

  it.each([
    ['a moment after the end', false, DURATION_MS + 1, 'after_the_end'],
    ['a video without frames', true, 1, 'moment_unreadable'],
  ])('refuses %s', async (_name, broken, atMs, code) => {
    const response = await send('POST', 'posts', body(await video({ broken }), { atMs }));
    expect(await refusal(response)).toEqual({
      status: 422,
      code: 'unprocessable',
      details: [{ path: 'body.items.0.media.0.cover.atMs', code }],
    });
  });

  it('is taken with no transaction open, and once for the same request', async () => {
    const clip = await video();
    const open: number[] = [];
    const { withFile } = media.store;
    const spy = vi.spyOn(media.store, 'withFile').mockImplementation(async (key, use) => {
      open.push(await openTransactions(media.db));
      return await withFile(key, use);
    });
    const sendTwice = async (method: 'POST' | 'PATCH', path: string, content: object) => {
      const key = randomUUID();
      const sent = () => media.call(media.a, method, path, { body: content, key });
      const post = (await (await sent()).json()) as Post;
      const again = await sent();
      expect(again.headers.get('idempotent-replayed')).toBe('true');
      expect(coverOf((await again.json()) as Post)).toEqual(coverOf(post));
      return post;
    };
    try {
      const post = await sendTwice('POST', 'posts', body(clip, { atMs: 700 }));
      const edit = { ...body(clip, { atMs: 900 }), expectedVersion: post.version };
      await sendTwice('PATCH', `posts/${post.id}`, edit);
    } finally {
      spy.mockRestore();
    }
    expect(open).toEqual([0, 0]);
  });

  it('has a time limit for all moments of a request together', async () => {
    const clip = uuidOf({ id: await video() });
    const { workspaceId } = media.a;
    const ctx = {
      logger: SILENT,
      authorize: () => undefined,
      tenant: (fn: (trx: TenantDb) => Promise<unknown>) =>
        media.db.withTenant(workspaceId, asUser(media.a), fn),
    } as unknown as RequestContext;
    const stills = createStills({ db: media.db, store: media.store, allMs: 0 });
    const moments = [0, 1000].map((atMs) => ({ videoId: clip, atMs }));
    const taken = await stills.take(ctx, workspaceId, moments);
    const saved = await ctx.tenant((trx) =>
      Promise.all(moments.map((one) => taken.save(trx, one))),
    );
    expect(saved).toEqual([{ code: 'moment_too_slow' }, { code: 'moment_too_slow' }]);
  });

  it('is refused with a name for it when the server can not take pictures at all', async () => {
    const clip = uuidOf({ id: await video() });
    const { workspaceId } = media.a;
    const error = vi.fn();
    const ctx = {
      logger: { error },
      authorize: () => undefined,
      tenant: (fn: (trx: TenantDb) => Promise<unknown>) =>
        media.db.withTenant(workspaceId, asUser(media.a), fn),
    } as unknown as RequestContext;
    const tools = { ffmpeg: join(media.root, 'no-ffmpeg') };
    const stills = createStills({ db: media.db, store: media.store, tools });
    const moment = { videoId: clip, atMs: 0 };
    const taken = await stills.take(ctx, workspaceId, [moment]);
    expect(await ctx.tenant((trx) => taken.save(trx, moment))).toEqual({
      code: 'moment_unreadable',
    });
    expect(error).toHaveBeenCalledOnce();
  });

  it('refuses more than ten moments at once', async () => {
    const clip = await video();
    const list = Array.from({ length: 11 }, (_, index) => ({
      mediaId: clip,
      cover: { atMs: index },
    }));
    const response = await send('POST', 'posts', { items: [{ doc: doc('x'), media: list }] });
    expect(await refusal(response)).toMatchObject({
      status: 422,
      details: [{ code: 'too_many_moments', limit: 10 }],
    });
  });

  it("can't be deleted from the library while a post uses it", async () => {
    const post = await draft(await video(), { atMs: 2200 });
    const id = coverOf(post)?.mediaId ?? '';
    const response = await media.call(media.a, 'DELETE', `media/${id}`, { key: randomUUID() });
    expect(response.status).toBe(409);
    const listed = await media.call(media.a, 'GET', 'media?kind=image');
    const { items } = (await listed.json()) as { items: { id: string; usageCount: number }[] };
    expect(items.find((one) => one.id === id)?.usageCount).toBe(1);
  });

  it('stays a picture without a time once its video is gone', async () => {
    const clip = await video();
    const cover = coverOf(await draft(clip, { atMs: 1000 }))?.mediaId ?? '';
    const stills = await owner.withActor({ kind: 'cli' }, async (trx) => {
      const ofClip = () =>
        trx
          .selectFrom('media_stills')
          .select('at_ms')
          .where('video_id', '=', uuidOf({ id: clip }))
          .execute();
      const before = await ofClip();
      await trx.deleteFrom('item_media').execute();
      await trx
        .deleteFrom('media_assets')
        .where('id', '=', uuidOf({ id: clip }))
        .execute();
      return { before, after: await ofClip() };
    });
    expect(stills).toEqual({ before: [{ at_ms: 1000 }], after: [] });
    expect((await asset(cover)).kind).toBe('image');
  });
});

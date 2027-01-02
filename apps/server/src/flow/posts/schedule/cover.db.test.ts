import { buffer } from 'node:stream/consumers';
import { decodePublicId } from '@kronaut/core';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { putBytes } from '@kronaut/media/testing';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { setPolicy } from '../../../steps/approvals/testing.ts';
import { internalBrand, newBrand } from '../../../steps/brands/testing.ts';
import { image, insertFile } from '../draft/testing.ts';
import type { PostDto } from '../read/dto.ts';
import {
  call,
  create,
  db,
  doc,
  errorOf,
  insertAccount,
  insertGrant,
  internal,
  owner,
  ownerAuth,
  ownerId,
  publishNow,
  requested,
  SYSTEM,
  scheduleCall,
  scheduled,
  startPosts,
  stopPosts,
  store,
  workspaceId,
} from '../testing.ts';

let test: TestDatabase;
let instagram: string;
let threads: string;
let clip: string;
let picture: string;

const uuid = (mediaId: string) => decodePublicId('media', mediaId) ?? '';

beforeAll(async () => {
  test = await startTestDatabase();
  await startPosts(test);
  await setPolicy({ mode: 'none' });
  instagram = await insertAccount('Instagram', workspaceId, 'instagram');
  threads = await insertAccount('Threads', workspaceId, 'threads');
  clip = await insertFile({ kind: 'video', mime: 'video/mp4' });
  picture = await image();
});

afterAll(async () => {
  await stopPosts();
  await test?.stop();
});

const items = (cover: string | null, mediaId = clip) => [
  {
    doc: doc('Harbour'),
    media: [{ mediaId, cover: cover === null ? null : { mediaId: cover } }],
  },
];

function reel(cover: string | null, accountId = instagram) {
  const publishType = accountId === instagram ? 'reel' : 'video';
  return { items: items(cover), destinations: [{ accountId, publishType }] };
}

const coverOf = (post: PostDto) => post.items[0]?.media[0]?.cover;

async function frozen(post: PostDto) {
  return await owner.withActor(SYSTEM, async (trx) => {
    const row = await trx
      .selectFrom('post_destinations as d')
      .innerJoin('post_revisions as r', (join) =>
        join
          .onRef('r.post_id', '=', 'd.post_id')
          .onRef('r.post_version', '=', 'd.frozen_post_version'),
      )
      .select(['d.content_hash', 'r.snapshot'])
      .where('d.post_id', '=', internal(post.id))
      .executeTakeFirstOrThrow();
    const { variants } = row.snapshot as {
      variants: { items: { media: { cover?: object }[] }[] }[];
    };
    return {
      hash: row.content_hash?.toString('hex'),
      cover: variants[0]?.items[0]?.media[0]?.cover,
    };
  });
}

describe('the cover of a video in a draft', () => {
  it('is an image from the library and is read back', async () => {
    const post = await create(ownerAuth, reel(picture));
    expect(coverOf(post)).toEqual({ mediaId: picture, atMs: null });
    expect(coverOf(await create(ownerAuth, reel(null)))).toBeNull();
  });

  it('stays on a copy of the post', async () => {
    const post = await create(ownerAuth, reel(picture));
    const response = await call('POST', `posts/${post.id}/duplicate`, ownerAuth, {});
    expect(response.status).toBe(201);
    expect(coverOf((await response.json()) as PostDto)).toEqual({ mediaId: picture, atMs: null });
  });

  it('is refused for anything but a video of the main post and a ready image', async () => {
    const at = 'body.items.0.media.0.cover';
    for (const [list, detail] of [
      [items(picture, picture), { path: at, code: 'cover_needs_video' }],
      [items(clip), { path: `${at}.mediaId`, code: 'not_an_image' }],
      [items('med_nothing'), { path: `${at}.mediaId`, code: 'not_found' }],
      [
        [{ doc: doc('main') }, ...items(picture).map((item) => ({ ...item, role: 'thread' }))],
        { path: 'body.items.1.media.0.cover', code: 'cover_not_allowed' },
      ],
    ] as const) {
      const response = await call('POST', 'posts', ownerAuth, { items: list });
      expect(response.status).toBe(422);
      expect((await errorOf(response)).details).toEqual([detail]);
    }
  });

  it('counts as a use of the image', async () => {
    const own = await image();
    await create(ownerAuth, reel(own));
    const response = await call('DELETE', `media/${own}`, ownerAuth);
    expect(response.status).toBe(409);
  });

  it("makes the post agent-written when an agent wrote the image's words", async () => {
    const own = await image();
    const grant = await owner.withActor(SYSTEM, (trx) =>
      trx.selectFrom('access_grants').select('id').limit(1).executeTakeFirstOrThrow(),
    );
    const brand = await newBrand('Words on a cover');
    await db.withTenant(workspaceId, { kind: 'grant', id: grant.id }, (trx) =>
      trx
        .insertInto('brand_images')
        .values({
          workspace_id: workspaceId,
          media_asset_id: uuid(own),
          brand_id: internalBrand(brand),
          style_version: 1,
          layout: 'headline',
          layout_version: 1,
          format: 'square',
          background: 'main',
          texts: JSON.stringify({ headline: 'Words' }),
        })
        .execute(),
    );
    const response = await scheduleCall(await create(ownerAuth, reel(own)), { mode: 'asap' });
    expect((await errorOf(response)).code).toBe('approval_required');
    const plain = await create(ownerAuth, reel(picture));
    expect((await scheduleCall(plain, { mode: 'asap' })).status).toBe(200);
  });
});

describe('the cover of a video in frozen content', () => {
  it('is frozen with the time of the moment it shows and changes the hash', async () => {
    const without = await frozen(await scheduled(await create(ownerAuth, reel(null))));
    const withCover = await frozen(await scheduled(await create(ownerAuth, reel(picture))));
    expect(without.cover).toBeUndefined();
    expect(withCover.cover).toEqual({
      assetId: uuid(picture),
      sha256: expect.stringMatching(/^[0-9a-f]{64}$/),
      mime: 'image/jpeg',
      bytes: 1000,
      aiGenerated: false,
    });
    expect(withCover.hash).not.toBe(without.hash);

    const still = await image();
    await db.withTenant(workspaceId, { kind: 'user', id: ownerId }, (trx) =>
      trx
        .insertInto('media_stills')
        .values({
          workspace_id: workspaceId,
          image_id: uuid(still),
          video_id: uuid(clip),
          at_ms: 1500,
        })
        .execute(),
    );
    const moment = await frozen(await scheduled(await create(ownerAuth, reel(still))));
    expect(moment.cover).toMatchObject({ assetId: uuid(still), atMs: 1500 });
  });

  it('ends a request for approval when it changes', async () => {
    const post = await requested(await create(ownerAuth, reel(picture)));
    expect(post.approval?.state).toBe('open');
    const response = await call('PATCH', `posts/${post.id}`, ownerAuth, {
      expectedVersion: post.version,
      items: items(await image()),
    });
    expect(response.status).toBe(200);
    expect(((await response.json()) as PostDto).approval?.state).toBe('voided');
  });

  it("marks a person's post as agent-written when an agent changes it", async () => {
    const post = await create(ownerAuth, reel(picture));
    const agent = await insertGrant({ scopes: ['posts:read', 'posts:draft', 'media:read'] });
    const response = await call('PATCH', `posts/${post.id}`, agent, {
      expectedVersion: post.version,
      items: items(null),
    });
    expect(response.status).toBe(200);
    const edited = (await response.json()) as PostDto;
    const refused = await scheduleCall(edited, { mode: 'asap' });
    expect((await errorOf(refused)).code).toBe('approval_required');
  });
});

describe('a cover whose file is damaged', () => {
  async function withLostCover(...accounts: string[]) {
    const cover = await image();
    const { destinations: _, ...content } = reel(cover);
    const destinations = accounts.flatMap((account) => reel(cover, account).destinations);
    const post = await create(ownerAuth, { ...content, destinations });
    const { storage_key: key } = await owner.withActor(SYSTEM, (trx) =>
      trx
        .updateTable('media_assets')
        .set({ damaged_at: new Date() })
        .where('id', '=', uuid(cover))
        .returning('storage_key')
        .executeTakeFirstOrThrow(),
    );
    const good = (await store.open(key))?.stream;
    if (good === undefined) throw new Error('the cover has no file');
    const bytes = await buffer(good);
    await store.delete(key);
    return { post, cover, putBack: () => putBytes(store, key, bytes) };
  }

  it('can go into a draft, but not out on a network that shows it', async () => {
    const { post, putBack } = await withLostCover(threads, instagram);
    const path = expect.stringMatching(/^destinations\.[01]\.items\.0\.media\.0\.cover$/);
    const issues = [{ path, code: 'media_damaged' }];
    const preflight = await call('GET', `posts/${post.id}/preflight`, ownerAuth);
    expect(await preflight.json()).toMatchObject({ issues });
    const refused = await scheduleCall(post, { mode: 'asap' });
    expect(refused.status).toBe(422);
    expect((await errorOf(refused)).details).toEqual(issues);
    await putBack();
    expect((await scheduleCall(post, { mode: 'asap' })).status).toBe(200);
  });

  it('doesn’t matter where nobody sees it', async () => {
    const { post } = await withLostCover(threads);
    expect((await scheduleCall(post, { mode: 'asap' })).status).toBe(200);
  });
});

describe('the cover of a video and the networks', () => {
  it.each([
    ['type', 'image/png', 1000, 'cover_type_unsupported'],
    ['size', 'image/jpeg', 8_000_001, 'cover_too_large'],
  ])('is refused before scheduling when the network refuses its %s', async (...row) => {
    const [, mime, bytes, code] = row;
    const cover = await image(mime, bytes);
    const response = await scheduleCall(await create(ownerAuth, reel(cover)), { mode: 'asap' });
    expect(response.status).toBe(422);
    expect(await errorOf(response)).toMatchObject({
      code: 'preflight_failed',
      details: [{ path: 'destinations.0', code }],
    });
  });

  it('gets a link only for a network that takes covers', async () => {
    const signed = async (accountId: string) => {
      const post = await scheduled(await create(ownerAuth, reel(picture, accountId)));
      const ids: string[] = [];
      const signedUrl = async (_: string, id: string) => {
        ids.push(id);
        throw new Error('no media in these tests');
      };
      const id = decodePublicId('destination', post.destinations[0]?.id ?? '') ?? '';
      await publishNow(id, { media: { signedUrl } });
      return ids;
    };
    expect(await signed(instagram)).toEqual([uuid(clip), uuid(picture)]);
    expect(await signed(threads)).toEqual([uuid(clip)]);
  });
});

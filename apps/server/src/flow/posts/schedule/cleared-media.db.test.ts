import { randomBytes } from 'node:crypto';
import { decodePublicId, encodePublicId } from '@kronaut/core';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { mediaUsageRoute } from '../../../actors/media/library/library-routes.ts';
import { setPolicy } from '../../../steps/approvals/testing.ts';
import { whileHeld } from '../../../testing/lock-wait.ts';
import type { PostDto } from '../read/dto.ts';
import {
  CLI,
  call,
  create,
  doc,
  errorOf,
  fetched,
  inMinutes,
  insertAccount,
  owner,
  ownerAuth,
  readyMedia,
  requestCall,
  scheduleCall,
  scheduled,
  startPosts,
  stopPosts,
  TZ,
  VIDEO_PROVIDER,
  workspaceId,
} from '../testing.ts';

interface Destination {
  readonly accountId: string;
  readonly publishType: string;
}

let test: TestDatabase;
let IN_A: Destination;
let IN_B: Destination;

beforeAll(async () => {
  test = await startTestDatabase();
  await startPosts(test);
  const a = await insertAccount('Video A', undefined, VIDEO_PROVIDER);
  IN_A = { accountId: a, publishType: 'post' };
  const b = await insertAccount('Video B', undefined, VIDEO_PROVIDER);
  IN_B = { accountId: b, publishType: 'post' };
  await setPolicy({ mode: 'none', allow_self_approval: true, reschedule_tolerance_min: 0 });
});

afterAll(async () => {
  await stopPosts();
  await test?.stop();
});

async function insertVideo(): Promise<string> {
  return await owner.withActor(CLI, async (trx) => {
    const { id } = await trx
      .insertInto('media_assets')
      .values({
        workspace_id: workspaceId,
        kind: 'video',
        state: 'ready',
        storage_key: randomBytes(32).toString('hex'),
        sha256: randomBytes(32),
        mime: 'video/mp4',
        bytes: '10',
        width: 1080,
        height: 1920,
        duration_ms: 6000,
      })
      .returning('id')
      .executeTakeFirstOrThrow();
    return encodePublicId('media', id);
  });
}

function setCleared(video: string, cleared: boolean) {
  const at = cleared ? sql`now()` : sql`null`;
  return owner.withActor(CLI, (trx) =>
    sql`update media_assets set original_purged_at = ${at}
         where id = ${decodePublicId('media', video)}`.execute(trx),
  );
}

function using(...mediaIds: string[]) {
  return [{ doc: doc('S videom'), media: mediaIds.map((mediaId) => ({ mediaId })) }];
}

function inTwoHours() {
  return { mode: 'instant', scheduleLocal: inMinutes(120), scheduleTz: TZ };
}

async function withCleared(): Promise<{ post: PostDto; video: string }> {
  const video = await insertVideo();
  const post = await create(ownerAuth, { items: using(video), destinations: [IN_A] });
  await setCleared(video, true);
  return { post, video };
}

async function refusal(response: Response) {
  expect(response.status).toBe(422);
  return await errorOf(response);
}

const AT_FIRST = [{ path: 'destinations.0.items.0.media.0', code: 'media_cleared' }];

describe('a post with a cleared video', () => {
  it('can be saved with the video it has', async () => {
    const { post, video } = await withCleared();
    const response = await call('PATCH', `posts/${post.id}`, ownerAuth, {
      expectedVersion: post.version,
      items: [{ doc: doc('Nový text'), media: [{ mediaId: video }] }],
    });
    expect(response.status).toBe(200);
    expect((await fetched(post)).items[0]?.media).toMatchObject([{ mediaId: video }]);
  });

  it('can be copied with its video', async () => {
    const { post, video } = await withCleared();
    const response = await call('POST', `posts/${post.id}/duplicate`, ownerAuth, {});
    expect(response.status).toBe(201);
    const copy = (await response.json()) as PostDto;
    expect(copy.items[0]?.media).toMatchObject([{ mediaId: video }]);
  });

  it('is refused when it is scheduled, at the place of the video', async () => {
    const { post } = await withCleared();
    expect(await refusal(await scheduleCall(post, inTwoHours()))).toMatchObject({
      code: 'preflight_failed',
      details: AT_FIRST,
    });
    expect((await fetched(post)).destinations[0]?.state).toBe('draft');
  });

  it('is refused when it starts a series', async () => {
    const { post } = await withCleared();
    const repeating = { ...inTwoHours(), repeat: { freq: 'daily', count: 3 } };
    expect(await refusal(await scheduleCall(post, repeating))).toMatchObject({
      code: 'preflight_failed',
      details: AT_FIRST,
    });
    expect((await fetched(post)).seriesId).toBeNull();
  });

  it('is refused when somebody asks for its approval', async () => {
    const { post } = await withCleared();
    const { mode: _, ...schedule } = inTwoHours();
    expect(await refusal(await requestCall(post, { schedule }))).toMatchObject({
      code: 'preflight_failed',
      details: AT_FIRST,
    });
  });

  it('is refused when it is marked evergreen, and taken once the video is back', async () => {
    const { post, video } = await withCleared();
    const mark = () => call('PUT', `posts/${post.id}/evergreen`, ownerAuth, {});
    expect(await refusal(await mark())).toMatchObject({
      code: 'preflight_failed',
      details: AT_FIRST,
    });
    expect((await call('GET', `posts/${post.id}/evergreen`, ownerAuth)).status).toBe(404);
    await setCleared(video, false);
    expect((await mark()).status).toBe(200);
  });

  it('is named by the preflight', async () => {
    const { post } = await withCleared();
    const response = await call('GET', `posts/${post.id}/preflight`, ownerAuth);
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ issues: AT_FIRST });
  });

  it('is refused at the channel whose text has the video, not at the other', async () => {
    const video = await insertVideo();
    const post = await create(ownerAuth, {
      items: [{ doc: doc('Bez videa') }],
      variants: [{ items: using(video) }],
      destinations: [IN_A, { ...IN_B, variant: 0 }],
    });
    await setCleared(video, true);
    const { details } = await refusal(await scheduleCall(post, inTwoHours()));
    expect(details).toEqual([
      {
        path: expect.stringMatching(/^destinations\.[01]\.items\.0\.media\.0$/),
        code: 'media_cleared',
      },
    ]);
  });
});

it('goes out with a cleared video in a part that its network leaves out', async () => {
  const video = await insertVideo();
  const items = [{ doc: doc('Prvý') }, { role: 'thread', ...using(video)[0] }];
  const post = await create(ownerAuth, { items, destinations: [IN_A] });
  await setCleared(video, true);
  expect((await scheduleCall(post, inTwoHours())).status).toBe(200);
});

describe('a post without the cleared video', () => {
  const AT_MEDIA = 'body.items.0.media.0.mediaId';

  it("doesn't get it when it is created", async () => {
    const { video } = await withCleared();
    const response = await call('POST', 'posts', ownerAuth, { items: using(video) });
    expect(await refusal(response)).toMatchObject({
      code: 'unprocessable',
      details: [{ path: AT_MEDIA, code: 'media_cleared' }],
    });
  });

  it("doesn't get it when it is changed, not even beside media it has", async () => {
    const { video } = await withCleared();
    const post = await create(ownerAuth, { items: using(readyMedia) });
    const response = await call('PATCH', `posts/${post.id}`, ownerAuth, {
      expectedVersion: post.version,
      items: using(readyMedia, video),
    });
    expect(await refusal(response)).toMatchObject({
      details: [{ path: 'body.items.0.media.1.mediaId', code: 'media_cleared' }],
    });
  });
});

describe('the posts that use a file', () => {
  async function linksIn(post: PostDto, mediaId: string) {
    const response = await call('GET', `media/${mediaId}/usage`, ownerAuth);
    const { items } = mediaUsageRoute.response.parse(await response.json());
    return items.find((item) => item.postId === post.id)?.links;
  }

  function setLink(destination: { readonly id: string } | undefined, url: string) {
    const id = decodePublicId('destination', destination?.id ?? '');
    return owner.withActor(CLI, (trx) =>
      sql`update post_destinations set remote_url = ${url} where id = ${id}`.execute(trx),
    );
  }

  it('come with their links to the network, only for the channels that got the video', async () => {
    const video = await insertVideo();
    const live = await scheduled(
      await create(ownerAuth, {
        items: using(video),
        variants: [{ items: [{ doc: doc('Bez videa') }] }],
        destinations: [IN_A, { ...IN_B, variant: 0 }],
      }),
    );
    const waiting = await create(ownerAuth, { items: using(video), destinations: [IN_A] });
    const url = 'https://social.example.test/@a/1';
    const channel = (accountId: string) => live.destinations.find((d) => d.accountId === accountId);
    await setLink(channel(IN_A.accountId), url);
    await setLink(channel(IN_B.accountId), 'https://social.example.test/@b/1');

    const response = await call('GET', `media/${video}/usage`, ownerAuth);
    const { items } = mediaUsageRoute.response.parse(await response.json());
    expect(new Map(items.map((item) => [item.postId, item.links]))).toEqual(
      new Map([
        [live.id, [{ provider: VIDEO_PROVIDER, url }]],
        [waiting.id, []],
      ]),
    );
  });

  it('come with their links for a cover too, only for the channels whose text has it', async () => {
    const media = { mediaId: await insertVideo() };
    const withCover = { ...media, cover: { mediaId: readyMedia } };
    const live = await scheduled(
      await create(ownerAuth, {
        items: [{ doc: doc('S titulkou'), media: [withCover] }],
        variants: [{ items: [{ doc: doc('Bez titulky'), media: [media] }] }],
        destinations: [IN_A, { ...IN_B, variant: 0 }],
      }),
    );
    const links = new Map([
      [IN_A.accountId, 'https://social.example.test/@a/2'],
      [IN_B.accountId, 'https://social.example.test/@b/2'],
    ]);
    for (const destination of live.destinations) {
      await setLink(destination, links.get(destination.accountId) ?? '');
    }
    expect(await linksIn(live, readyMedia)).toEqual([
      { provider: VIDEO_PROVIDER, url: links.get(IN_A.accountId) },
    ]);
  });
});

describe('a video that is cleared at the same time', () => {
  const uses: readonly [string, (post: PostDto) => Promise<Response>][] = [
    ['scheduling', (post) => scheduleCall(post, inTwoHours())],
    ['marking evergreen', (post) => call('PUT', `posts/${post.id}/evergreen`, ownerAuth, {})],
  ];

  it.each(uses)('is seen, because %s waits for the clearing', async (_, use) => {
    const video = await insertVideo();
    const post = await create(ownerAuth, { items: using(video), destinations: [IN_A] });
    const id = decodePublicId('media', video) ?? '';
    const response = await whileHeld(
      owner,
      async (trx) => {
        await sql`select id from media_assets where id = ${id} for update`.execute(trx);
        await sql`update media_assets set original_purged_at = now() where id = ${id}`.execute(trx);
      },
      () => use(post),
    );
    expect(await refusal(response)).toMatchObject({ details: AT_FIRST });
  });
});

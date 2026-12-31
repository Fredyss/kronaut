import { decodePublicId, encodePublicId } from '@kronaut/core';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { pino } from 'pino';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { provisionTestWorkspace, requestAs } from '../../../base/http/testing.ts';
import { eraseDeletedPosts } from '../../../flow/posts/draft/erase-deleted.ts';
import type { PostDto } from '../../../flow/posts/read/dto.ts';
import {
  app,
  BASE,
  db,
  doc,
  fake,
  fetched,
  ownerAuth,
  ownerId,
  providers,
  publishing,
  readyMedia,
  scheduled,
  stopPosts,
  VIDEO_PROVIDER,
} from '../../../flow/posts/testing.ts';
import { POSTER_TRANSFORM } from '../../../records/original-availability/thumbnail.ts';
import { runPublish } from '../../../steps/publish/task.ts';
import { act, destinationRow, internalDestination, moveTo } from '../../destinations/testing.ts';
import { now, pass, request, run, runAfterADay, startAnew, tally } from './testing/runs.ts';
import {
  channel,
  channels,
  draftWith,
  item,
  publishPart,
  query,
  sent,
  startClearing,
  video,
} from './testing.ts';

let test: TestDatabase;

beforeAll(async () => {
  test = await startTestDatabase();
  await startClearing(test);
});

afterAll(async () => {
  await stopPosts();
  await test?.stop();
});

beforeEach(startAnew);

const signed = { signedUrl: () => Promise.resolve('https://media.example.test/video') };
const on = (accountId: string, more: object = {}) => ({ accountId, publishType: 'post', ...more });

async function cancel(post: PostDto, accountId: string): Promise<void> {
  const channel = (await fetched(post)).destinations.find((one) => one.accountId === accountId);
  const path = `posts/${post.id}/destinations/${channel?.id}/cancel`;
  await request('POST', path, { expectedVersion: channel?.version });
}

describe('of a post with several videos', () => {
  it('the video of a channel that was canceled never went out, so it stays', async () => {
    const [main, variant] = [await video(), await video()];
    const post = await scheduled(
      await draftWith([main], {
        variants: [{ items: [item(variant)] }],
        destinations: [on(channels[0]), on(channels[1], { variant: 0 })],
      }),
    );
    const first = post.destinations.findIndex(({ accountId }) => accountId === channels[0]);
    await publishPart(post, first);
    await cancel(post, channels[1]);
    expect(await runAfterADay()).toEqual(tally({ cleared: 1 }));
    expect([await now(main), await now(variant)]).toEqual(['cleared', 'stored']);
    await pass(1000);
    expect(await run()).toEqual(tally());
    expect(await now(variant)).toBe('stored');
  });

  it('all of them go once each channel has published its own', async () => {
    const [main, second, variant] = [await video(), await video(), await video()];
    const post = await scheduled(
      await draftWith([main, second], {
        variants: [{ items: [item(variant)] }],
        destinations: [on(channels[0]), on(channels[1], { variant: 0 })],
      }),
    );
    await publishPart(post, 0);
    expect(await runAfterADay()).toEqual(tally());
    await publishPart(post, 1);
    expect(await runAfterADay()).toEqual(tally({ cleared: 3 }));
  });

  it('that of another kind of post on the same channel stays when this one was canceled', async () => {
    const [main, story] = [await video(), await video()];
    const kinds = [on(channels[0]), on(channels[0], { publishType: 'story', variant: 0 })];
    const post = await scheduled(
      await draftWith([main], { variants: [{ items: [item(story)] }], destinations: kinds }),
    );
    const isStory = ({ publishType }: { publishType: string }) => publishType === 'story';
    await publishPart(
      post,
      post.destinations.findIndex((one) => !isStory(one)),
    );
    const { id, version } = (await fetched(post)).destinations.find(isStory) ?? {};
    const body = { expectedVersion: version };
    await request('POST', `posts/${post.id}/destinations/${id}/cancel`, body);
    expect(await runAfterADay()).toEqual(tally({ cleared: 1 }));
    expect([await now(main), await now(story)]).toEqual(['cleared', 'stored']);
  });

  function takeThreads() {
    const media = providers.get(VIDEO_PROVIDER)?.manifest.postTypes[0]?.media;
    if (media === undefined) throw new Error('the fake network has no post type');
    fake.configureChain({ thread: { maxItems: 5, media } });
  }

  it('that of a later part stays when this part was canceled', async () => {
    takeThreads();
    const [main, later] = [await video(), await video()];
    const items = [item(main), { role: 'thread', ...item(later) }];
    const post = await scheduled(await draftWith([], { items }));
    await publishPart(post);
    await cancel(post, channels[0]);
    expect(await runAfterADay()).toEqual(tally({ cleared: 1 }));
    expect([await now(main), await now(later)]).toEqual(['cleared', 'stored']);
  });

  it('that of a later part goes too once this part was confirmed', async () => {
    takeThreads();
    const [main, later] = [await video(), await video()];
    const items = [item(main), { role: 'thread', ...item(later) }];
    const post = await scheduled(await draftWith([], { items }));
    await publishPart(post);
    expect(await runAfterADay()).toEqual(tally());
    await publishPart(post);
    expect((await fetched(post)).destinations[0]?.state).toBe('published');
    expect(await runAfterADay()).toEqual(tally({ cleared: 2 }));
  });
});

describe('of a post that was changed after it was scheduled', () => {
  it('only the video that it went out with goes, not the one it had before', async () => {
    const [before, after] = [await video(), await video()];
    const first = await scheduled(await draftWith([before]));
    await request('POST', `posts/${first.id}/unschedule`, { expectedVersion: first.version });
    const { version } = await fetched(first);
    const changed = { expectedVersion: version, items: [item(after)] };
    await request('PATCH', `posts/${first.id}`, changed);
    await publishPart(await scheduled(await fetched(first)));
    expect(await runAfterADay()).toEqual(tally({ cleared: 1 }));
    expect([await now(before), await now(after)]).toEqual(['stored', 'cleared']);
  });
});

describe('a video that a person published', () => {
  it('goes like one that was published here', async () => {
    const clip = await video();
    const post = await scheduled(await draftWith([clip]));
    const destinationId = await internalDestination(post);
    await moveTo(destinationId, 'unconfirmed');
    const { version } = await destinationRow(destinationId);
    const publicId = post.destinations[0]?.id ?? '';
    const marked = await act({ post, destinationId, publicId, version }, 'mark-published');
    expect(marked.status).toBe(200);
    expect(await runAfterADay()).toEqual(tally({ cleared: 1 }));
    expect(await now(clip)).toBe('cleared');
  });
});

describe('what nothing shows to have gone out as a video', () => {
  it('stays when it is an image, even with a picture like that of a video', async () => {
    const [image] = await query(sql<{ id: string; key: string }>`
      select id, storage_key as key from media_assets
       where id = ${decodePublicId('media', readyMedia)}`);
    if (image === undefined) throw new Error('the image has no row');
    await query(sql`
      insert into media_renditions (workspace_id, media_asset_id, purpose, transform_hash,
                                    storage_key, sha256, mime, bytes)
      select workspace_id, id, 'thumb_768', ${POSTER_TRANSFORM}, repeat('a', 64), sha256, mime, 64
        from media_assets where id = ${image.id}`);
    const items = [{ doc: doc('S obrázkom'), media: [{ mediaId: readyMedia }] }];
    const post = await scheduled(await draftWith([], { items }));
    await publishPart(post);
    expect((await fetched(post)).destinations[0]?.state).toBe('published');
    expect(await runAfterADay()).toEqual(tally());
    expect(await now(image)).toBe('stored');
  });

  it('stays once the only post it went out in is erased for good', async () => {
    const [clip, twice] = [await video(), await video()];
    const post = await sent(clip, twice);
    await sent(twice);
    await request('DELETE', `posts/${post.id}`);
    await run();
    await query(sql`update posts set deleted_at = now() - interval '31 days'
                     where deleted_at is not null`);
    await eraseDeletedPosts({ db, logger: pino({ level: 'silent' }) });
    expect(await runAfterADay()).toEqual(tally({ cleared: 1 }));
    expect([await now(clip), await now(twice)]).toEqual(['stored', 'cleared']);
  });
});

describe('two workspaces', () => {
  it('each have their own setting and wait', async () => {
    const ws = await provisionTestWorkspace(db, ownerId, 'ws-second');
    const url = `${BASE}/v1/workspaces/${encodePublicId('workspace', ws)}`;
    const there = async (method: 'POST' | 'PATCH', path: string, body: object) => {
      const response = await requestAs(app, ownerAuth, { method, url: `${url}/${path}`, body });
      expect([path, response.ok]).toEqual([path, true]);
      return (await response.json()) as PostDto;
    };
    const clips = [await video(), await video(ws)] as const;
    await sent(clips[0]);
    const destinations = [on(await channel('Elsewhere', ws))];
    const draft = await there('POST', 'posts', { items: [item(clips[1])], destinations });
    const asap = { expectedVersion: draft.version, mode: 'asap' };
    const { destinations: queued } = await there('POST', `posts/${draft.id}/schedule`, asap);
    const id = decodePublicId('destination', queued[0]?.id ?? '') ?? '';
    await runPublish(publishing({ media: signed }), { workspaceId: ws, id });
    const both = async () => [await now(clips[0]), await now(clips[1])];

    expect(await runAfterADay()).toEqual(tally({ cleared: 1 }));
    expect(await both()).toEqual(['cleared', 'stored']);
    await there('PATCH', 'media-clearing', { clearAfterDays: 1 });
    expect(await run()).toEqual(tally());
    expect(await both()).toEqual(['cleared', 'waits']);
    await pass(24.1);
    expect(await run()).toEqual(tally({ cleared: 1 }));
    expect(await both()).toEqual(['cleared', 'cleared']);
  });
});

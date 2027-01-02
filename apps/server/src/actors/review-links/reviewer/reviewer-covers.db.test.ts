import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { image, insertFile } from '../../../flow/posts/draft/testing.ts';
import {
  create,
  doc,
  insertAccount,
  startPosts,
  stopPosts,
  workspaceId,
} from '../../../flow/posts/testing.ts';
import { addMember, type Member, setPolicy } from '../../../steps/approvals/testing.ts';
import type { ReviewPostDto } from './content.ts';
import { allowReviewers, asReviewer, makeLink, opened } from './testing.ts';

let test: TestDatabase;
let maker: Member;

beforeAll(async () => {
  test = await startTestDatabase();
  await startPosts(test);
  await setPolicy({ mode: 'required', required_approvals: 2, allow_self_approval: false });
  await allowReviewers(true);
  maker = await addMember('cover-maker', true);
});

afterAll(async () => {
  await stopPosts();
  await test?.stop();
});

const SHOWN = [
  { width: 9, height: 16 },
  { width: 1, height: 1 },
];

it('shows the reviewer the cover on every channel and says who sets it there', async () => {
  const instagram = await insertAccount('Instagram', workspaceId, 'instagram');
  const byHand = await insertAccount('By hand', workspaceId, 'instagram');
  const threads = await insertAccount('Threads', workspaceId, 'threads');
  const youtube = await insertAccount('YouTube', workspaceId, 'youtube');
  const clip = await insertFile({ kind: 'video', mime: 'video/mp4' });
  const picture = await image();
  const post = await create(maker.auth, {
    items: [{ doc: doc('Harbour'), media: [{ mediaId: clip, cover: { mediaId: picture } }] }],
    destinations: [
      { accountId: instagram, publishType: 'reel' },
      { accountId: byHand, publishType: 'reel', deliveryMode: 'reminder' },
      { accountId: threads, publishType: 'video' },
      { accountId: youtube, publishType: 'video' },
    ],
  });
  const link = await makeLink(maker.auth, [post.id]);
  const cookie = await opened(link.token);
  const response = await asReviewer('GET', { cookie, path: 'posts' });
  const { items } = (await response.json()) as { items: ReviewPostDto[] };
  const covers = Object.fromEntries(
    items[0]?.destinations.map((d) => [d.channelName, d.items[0]?.media[0]?.cover]) ?? [],
  );
  const cover = {
    id: picture,
    width: 1080,
    height: 1920,
    previewUrl: expect.stringMatching(/^http/),
  };
  expect(covers).toEqual({
    Instagram: { ...cover, use: { setBy: 'kronaut', shows: SHOWN } },
    'By hand': { ...cover, use: { setBy: 'person', shows: SHOWN } },
    YouTube: { ...cover, use: { setBy: 'kronaut', shows: [{ width: 9, height: 16 }] } },
    Threads: { ...cover, use: { setBy: 'nobody', shows: [] } },
  });
});

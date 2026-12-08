import { encodePublicId } from '@kronaut/core';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type * as z from 'zod';
import {
  type Auth,
  call,
  grantAuth,
  insertGrant,
  owner,
  ownerAuth,
  SYSTEM,
  viewerAuth,
} from '../../../flow/posts/testing.ts';
import { assign, newBrand } from '../../../steps/brands/testing.ts';
import { join, newGroup } from '../../../steps/groups/testing.ts';
import {
  hoursAfter,
  type Published,
  publishOne,
  pullAt,
  replies,
  startAnalytics,
  stopPosts,
} from '../testing.ts';
import type { SummarySchema } from './summary.ts';

type Summary = z.output<typeof SummarySchema>;

const JANUARY = 'from=2027-01-01&to=2027-01-31';
const FOLLOWERS = { followers: [{ day: '2027-01-04', value: 10 }], before: null };

let test: TestDatabase;
let first: Published;
let second: Published;
let other: Published;
let mixed: Published;

async function publishedAt(target: Published, at: string): Promise<void> {
  await owner.withActor(SYSTEM, (trx) =>
    trx
      .updateTable('post_destinations')
      .set({ published_at: new Date(at) })
      .where('id', '=', target.destinationId)
      .execute(),
  );
}

async function summary(query: string, auth: Auth = ownerAuth): Promise<Summary> {
  const response = await call('GET', `analytics/summary?${query}`, auth);
  expect(response.status).toBe(200);
  return (await response.json()) as Summary;
}

function channelOf(body: Summary, target: Published) {
  return body.channels.find((channel) => channel.channelId === target.channel);
}

beforeAll(async () => {
  test = await startTestDatabase();
  await startAnalytics(test);
  first = await publishOne('first');
  second = await publishOne('second', first.channel);
  other = await publishOne('other');
  mixed = await publishOne('mixed', undefined, first.channel);
  const old = await publishOne('old', first.channel);
  replies.set(first.remoteId, { likes: 5, comments: 2, views: 100 });
  replies.set(second.remoteId, { likes: 1, views: null });
  replies.set(other.remoteId, { likes: 3, reach: 7, quotes: null });
  replies.set(mixed.remoteId, { likes: 2 });
  replies.set(old.remoteId, { likes: 50, views: 500 });
  await pullAt(hoursAfter(first, 1));
  await publishedAt(second, '2027-01-06T10:00:00Z');
  await publishedAt(old, '2026-12-20T12:00:00Z');
});

afterAll(async () => {
  await stopPosts();
  await test?.stop();
});

describe('analytics summary', () => {
  it('sums the latest values of the posts published in the range, per channel and in all', async () => {
    const body = await summary(JANUARY, viewerAuth);
    expect(channelOf(body, first)).toEqual({
      channelId: first.channel,
      provider: 'fake',
      posts: 2,
      metrics: { likes: 6, comments: 2, views: 100 },
      engagements: 8,
      viewed: { engagements: 7, views: 100 },
      ...FOLLOWERS,
    });
    expect(channelOf(body, other)).toEqual({
      channelId: other.channel,
      provider: 'fake',
      posts: 1,
      metrics: { likes: 3, reach: 7, quotes: null },
      engagements: 3,
      viewed: null,
      ...FOLLOWERS,
    });
    expect(body.totals).toEqual({
      posts: 4,
      metrics: { likes: 11, comments: 2, views: 100, reach: 7, quotes: null },
      engagements: 13,
      viewed: { engagements: 7, views: 100 },
    });
    expect(body.days).toEqual([
      { day: '2027-01-04', posts: 3, engagements: 12, views: 100 },
      { day: '2027-01-06', posts: 1, engagements: 1, views: null },
    ]);
  });

  it('lists the top destinations by engagements with their post excerpt', async () => {
    const body = await summary(JANUARY);
    expect(body.topPosts.map((post) => [post.destinationId, post.engagements])).toEqual(
      [first, other, mixed, second].map((target, index) => [
        encodePublicId('destination', target.destinationId),
        [7, 3, 2, 1][index],
      ]),
    );
    expect(body.topPosts[0]).toMatchObject({
      postId: first.post.id,
      channelId: first.channel,
      publishedAt: '2027-01-04T06:00:00.000Z',
      excerpt: 'Ahoj',
      views: 100,
      metrics: { likes: 5, comments: 2, views: 100 },
    });
  });

  it('reports the follower count in effect before a later range', async () => {
    const body = await summary('from=2027-01-05&to=2027-01-31');
    expect(channelOf(body, first)).toMatchObject({
      posts: 1,
      followers: [],
      before: { day: '2027-01-04', value: 10 },
    });
    expect(body.totals.posts).toBe(1);
  });

  it('narrows the channels by channel, brand and group, and combines the filters', async () => {
    const brand = await newBrand('Acme');
    await assign(other.channel, brand);
    const group = await newGroup('Shops');
    await join(group, first.channel, other.channel);
    const posts = async (query: string) => (await summary(`${JANUARY}&${query}`)).totals.posts;
    expect(await posts(`channel=${first.channel}`)).toBe(2);
    expect(await posts(`brand=${brand.id}`)).toBe(1);
    expect(await posts('brand=none')).toBe(3);
    expect(await posts(`group=${group.id}`)).toBe(3);
    expect(await posts(`group=${group.id}&brand=${brand.id}`)).toBe(1);
    for (const unknown of ['channel=nope', 'brand=nope', 'group=nope']) {
      const body = await summary(`${JANUARY}&${unknown}`);
      expect(body).toEqual({
        from: '2027-01-01',
        to: '2027-01-31',
        totals: { posts: 0, metrics: {}, engagements: null, viewed: null },
        channels: [],
        days: [],
        topPosts: [],
      });
    }
  });

  it('needs analytics:read, and groups:read for the group filter', async () => {
    expect((await call('GET', `analytics/summary?${JANUARY}`, grantAuth)).status).toBe(403);
    const key = await insertGrant({ scopes: ['analytics:read'] });
    const group = await newGroup('Hidden');
    const denied = await call('GET', `analytics/summary?${JANUARY}&group=${group.id}`, key);
    expect(denied.status).toBe(403);
    const reversed = await call('GET', 'analytics/summary?from=2027-02-01&to=2027-01-01', key);
    expect(reversed.status).toBe(422);
  });

  it('gives a restricted key only its channels and the posts it may read', async () => {
    const key = await insertGrant({
      scopes: ['analytics:read'],
      accounts: [other.channel, mixed.channel],
    });
    const body = await summary(JANUARY, key);
    expect(body.channels.map((channel) => [channel.channelId, channel.posts])).toEqual([
      [other.channel, 1],
      [mixed.channel, 0],
    ]);
    expect(body.totals.posts).toBe(1);
    expect(body.topPosts).toHaveLength(1);
  });

  it('hides the excerpt and the link from a key without posts:read', async () => {
    const blind = await insertGrant({ scopes: ['analytics:read'] });
    const reader = await insertGrant({ scopes: ['analytics:read', 'posts:read'] });
    expect((await summary(JANUARY, blind)).topPosts[0]).toMatchObject({
      excerpt: null,
      remoteUrl: null,
    });
    expect((await summary(JANUARY, reader)).topPosts[0]?.excerpt).toBe('Ahoj');
  });
});

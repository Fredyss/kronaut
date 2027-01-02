import { decodePublicId, encodePublicId } from '@kronaut/core';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { Temporal } from 'temporal-polyfill';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { errorOf } from '../../../base/http/testing.ts';
import {
  type Auth,
  call,
  grantAuth,
  insertGrant,
  internal,
  owner,
  ownerAuth,
  SYSTEM,
  viewerAuth,
  workspaceId,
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
  stopAnalytics,
} from '../testing.ts';
import type { Summary } from './schema.ts';

const JANUARY = 'from=2055-01-01&to=2055-01-31';
const FEBRUARY = 'from=2055-02-01&to=2055-02-28';
const APRIL = 'from=2055-04-01&to=2055-04-30';
const FOLLOWERS = { followers: [{ day: '2055-01-04', value: 10 }], before: null };

let test: TestDatabase;
let first: Published;
let second: Published;
let other: Published;
let mixed: Published;

async function publishedAt(target: Published, at: string): Promise<void> {
  const result = await owner.withActor(SYSTEM, (trx) =>
    trx
      .updateTable('post_destinations')
      .set({ published_at: new Date(at) })
      .where('id', '=', target.destinationId)
      .executeTakeFirstOrThrow(),
  );
  expect(result.numUpdatedRows).toBe(1n);
}

async function summary(query: string, auth: Auth = ownerAuth): Promise<Summary> {
  const response = await call('GET', `analytics/summary?${query}`, auth);
  expect(response.status).toBe(200);
  return (await response.json()) as Summary;
}

function channelOf(body: Summary, target: Published) {
  return body.channels.find((channel) => channel.channelId === target.channel);
}

function emptyOf(from: string, to: string): Summary {
  return {
    from,
    to,
    totals: { destinations: 0, metrics: {}, engagements: null, viewed: null },
    channels: [],
    days: [],
    topPosts: [],
  };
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
  await publishedAt(second, '2055-01-06T10:00:00Z');
  await publishedAt(old, '2054-12-20T12:00:00Z');
});

afterAll(async () => {
  await stopAnalytics();
  await test?.stop();
});

describe('analytics summary', () => {
  it('sums the latest values of the destinations published in the range, per channel and in all', async () => {
    const body = await summary(JANUARY, viewerAuth);
    expect(channelOf(body, first)).toEqual({
      channelId: first.channel,
      provider: 'fake',
      destinations: 2,
      metrics: { likes: 6, comments: 2, views: 100 },
      engagements: 8,
      viewed: { engagements: 7, views: 100 },
      ...FOLLOWERS,
    });
    expect(channelOf(body, other)).toEqual({
      channelId: other.channel,
      provider: 'fake',
      destinations: 1,
      metrics: { likes: 3, reach: 7, quotes: null },
      engagements: 3,
      viewed: null,
      ...FOLLOWERS,
    });
    expect(body.totals).toEqual({
      destinations: 4,
      metrics: { likes: 11, comments: 2, views: 100, reach: 7, quotes: null },
      engagements: 13,
      viewed: { engagements: 7, views: 100 },
    });
    expect(body.days).toEqual([
      { day: '2055-01-04', destinations: 3, engagements: 12, views: 100 },
      { day: '2055-01-06', destinations: 1, engagements: 1, views: null },
    ]);
  });

  it('leaves out a destination that is not published, even with a publish time in the range', async () => {
    const unpublished = await owner.withActor(SYSTEM, (trx) =>
      trx
        .updateTable('post_destinations')
        .set({ published_at: new Date('2055-01-05T09:00:00Z') })
        .where('post_id', '=', internal(mixed.post.id))
        .where('social_account_id', '=', decodePublicId('socialAccount', first.channel) ?? '')
        .where('state', '<>', 'published')
        .executeTakeFirstOrThrow(),
    );
    expect(unpublished.numUpdatedRows).toBe(1n);
    const body = await summary(`${JANUARY}&channel=${first.channel}`);
    expect(body.totals.destinations).toBe(2);
    expect(body.days.map((day) => day.day)).not.toContain('2055-01-05');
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
      publishedAt: '2055-01-04T06:00:00.000Z',
      excerpt: 'Ahoj',
      views: 100,
      metrics: { likes: 5, comments: 2, views: 100 },
    });
  });

  it('reports the follower count in effect before a later range', async () => {
    const body = await summary('from=2055-01-05&to=2055-01-31');
    expect(channelOf(body, first)).toMatchObject({
      destinations: 1,
      followers: [],
      before: { day: '2055-01-04', value: 10 },
    });
    expect(body.totals.destinations).toBe(1);
  });

  it('narrows the channels by channel, brand and group, and combines the filters', async () => {
    const brand = await newBrand('Acme');
    await assign(other.channel, brand);
    const group = await newGroup('Shops');
    await join(group, first.channel, other.channel);
    const count = async (query: string) =>
      (await summary(`${JANUARY}&${query}`)).totals.destinations;
    expect(await count(`channel=${first.channel}`)).toBe(2);
    expect(await count(`brand=${brand.id}`)).toBe(1);
    expect(await count('brand=none')).toBe(3);
    expect(await count(`group=${group.id}`)).toBe(3);
    expect(await count(`group=${group.id}&brand=${brand.id}`)).toBe(1);
    for (const unknown of ['channel=nope', 'brand=nope', 'group=nope']) {
      expect(await summary(`${JANUARY}&${unknown}`)).toEqual(emptyOf('2055-01-01', '2055-01-31'));
    }
  });

  it('needs analytics:read, and groups:read for the group filter', async () => {
    expect((await call('GET', `analytics/summary?${JANUARY}`, grantAuth)).status).toBe(403);
    const key = await insertGrant({ scopes: ['analytics:read'] });
    const group = await newGroup('Hidden');
    const denied = await call('GET', `analytics/summary?${JANUARY}&group=${group.id}`, key);
    expect(denied.status).toBe(403);
  });

  it('gives a restricted key only its channels and the posts it may read', async () => {
    const key = await insertGrant({
      scopes: ['analytics:read'],
      accounts: [other.channel, mixed.channel],
    });
    const body = await summary(JANUARY, key);
    expect(body.channels.map((channel) => [channel.channelId, channel.destinations])).toEqual([
      [other.channel, 1],
      [mixed.channel, 0],
    ]);
    expect(body.totals.destinations).toBe(1);
    expect(body.topPosts).toHaveLength(1);
  });

  it('gives a restricted key an empty summary for a channel outside its scope', async () => {
    const key = await insertGrant({ scopes: ['analytics:read'], accounts: [other.channel] });
    const body = await summary(`${JANUARY}&channel=${first.channel}`, key);
    expect(body).toEqual(emptyOf('2055-01-01', '2055-01-31'));
  });

  it('gives a brand-restricted key only the channels of its brand', async () => {
    const brand = await newBrand('Scoped');
    const scoped = await publishOne('scoped');
    await publishedAt(scoped, '2055-04-10T12:00:00Z');
    await assign(scoped.channel, brand);
    const key = await insertGrant({ scopes: ['analytics:read'], brands: [brand.id] });
    const body = await summary(APRIL, key);
    expect(body.channels.map((channel) => channel.channelId)).toEqual([scoped.channel]);
    expect(body.totals.destinations).toBe(1);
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

describe('the publish type filter', () => {
  const MAY = 'from=2055-05-01&to=2055-05-31';

  it('narrows every figure to destinations of that type and keeps follower counts whole', async () => {
    const reel = await publishOne('reel');
    const plain = await publishOne('plain', reel.channel);
    await publishedAt(reel, '2055-05-03T10:00:00Z');
    await publishedAt(plain, '2055-05-04T10:00:00Z');
    replies.set(reel.remoteId, { likes: 4, views: 40 });
    replies.set(plain.remoteId, { likes: 9, views: 90 });
    await pullAt(Temporal.Instant.from('2055-05-10T10:00:00Z'));
    const typed = await owner.withActor(SYSTEM, async (trx) => {
      await sql`set local session_replication_role = replica`.execute(trx);
      return await trx
        .updateTable('post_destinations')
        .set({ publish_type: 'reel' })
        .where('id', '=', reel.destinationId)
        .executeTakeFirstOrThrow();
    });
    expect(typed.numUpdatedRows).toBe(1n);

    const whole = await summary(`${MAY}&channel=${reel.channel}`);
    expect(whole.totals).toMatchObject({ destinations: 2, engagements: 13 });
    const body = await summary(`${MAY}&channel=${reel.channel}&publishType=reel`);
    expect(body.totals).toEqual({
      destinations: 1,
      metrics: { likes: 4, views: 40 },
      engagements: 4,
      viewed: { engagements: 4, views: 40 },
    });
    expect(body.days).toEqual([{ day: '2055-05-03', destinations: 1, engagements: 4, views: 40 }]);
    expect(body.topPosts.map((post) => post.destinationId)).toEqual([
      encodePublicId('destination', reel.destinationId),
    ]);
    expect(channelOf(whole, reel)?.followers).toHaveLength(1);
    expect(channelOf(body, reel)?.followers).toEqual(channelOf(whole, reel)?.followers);
  });

  it('counts nothing for a type no destination has', async () => {
    const body = await summary(`${JANUARY}&publishType=story`);
    expect(body.totals.destinations).toBe(0);
    expect(body.days).toEqual([]);
    expect(body.topPosts).toEqual([]);
  });

  it('answers a malformed type with an empty summary', async () => {
    for (const type of ['Reel', 'a%00b', 'a'.repeat(41), '']) {
      expect(await summary(`${JANUARY}&publishType=${type}`)).toEqual(
        emptyOf('2055-01-01', '2055-01-31'),
      );
    }
  });
});

describe('the summary range', () => {
  it('defaults to the 30 days before today up to today, both included', async () => {
    const before = Temporal.Now.plainDateISO('UTC').toString();
    const body = await summary('');
    const after = Temporal.Now.plainDateISO('UTC').toString();
    expect([before, after]).toContain(body.to);
    expect(body.from).toBe(Temporal.PlainDate.from(body.to).subtract({ days: 30 }).toString());
  });

  it('takes at most 366 days and refuses a reversed range or a bad date', async () => {
    expect((await summary('from=2055-01-01&to=2056-01-01')).to).toBe('2056-01-01');
    const cases = [
      ['from=2055-01-01&to=2056-01-02', 'range_too_large'],
      ['from=2055-02-01&to=2055-01-01', 'range_invalid'],
    ];
    for (const [query, code] of cases) {
      const response = await call('GET', `analytics/summary?${query}`, ownerAuth);
      expect(response.status).toBe(422);
      expect((await errorOf(response)).details).toEqual([{ path: 'query.to', code }]);
    }
    const malformed = await call('GET', 'analytics/summary?from=2055-13-01', ownerAuth);
    expect(malformed.status).toBe(422);
  });

  it('counts a destination by its UTC publish day, both edges included', async () => {
    const start = await publishOne('start');
    const end = await publishOne('end', start.channel);
    const next = await publishOne('next', start.channel);
    await publishedAt(start, '2055-02-01T00:00:00Z');
    await publishedAt(end, '2055-02-28T23:59:59.999Z');
    await publishedAt(next, '2055-03-01T00:00:00Z');
    const body = await summary(`${FEBRUARY}&channel=${start.channel}`);
    expect(body.days.map((day) => [day.day, day.destinations])).toEqual([
      ['2055-02-01', 1],
      ['2055-02-28', 1],
    ]);
    expect(body.topPosts).toEqual([]);
  });

  it('leaves out a deleted post', async () => {
    const gone = await publishOne('gone');
    await publishedAt(gone, '2055-02-10T12:00:00Z');
    const deleted = await owner.withActor(SYSTEM, (trx) =>
      trx
        .updateTable('posts')
        .set({ deleted_at: new Date() })
        .where('id', '=', internal(gone.post.id))
        .executeTakeFirstOrThrow(),
    );
    expect(deleted.numUpdatedRows).toBe(1n);
    const body = await summary(`${FEBRUARY}&channel=${gone.channel}`);
    expect(body.totals.destinations).toBe(0);
  });

  it('uses the latest value of each metric', async () => {
    const read = await publishOne('read');
    await publishedAt(read, '2055-02-15T12:00:00Z');
    const snapshots = [
      { metric: 'likes', value: '4', at: '2055-02-15T13:00:00Z' },
      { metric: 'likes', value: '9', at: '2055-02-16T12:00:00Z' },
      { metric: 'views', value: '40', at: '2055-02-15T13:00:00Z' },
      { metric: 'views', value: null, at: '2055-02-16T12:00:00Z' },
    ];
    await owner.withActor(SYSTEM, (trx) =>
      trx
        .insertInto('post_metric_snapshots')
        .values(
          snapshots.map(({ metric, value, at }) => ({
            workspace_id: workspaceId,
            destination_id: read.destinationId,
            metric,
            value,
            observed_at: new Date(at),
            provider: 'fake',
            api_version: 'v-test',
          })),
        )
        .execute(),
    );
    const body = await summary(`${FEBRUARY}&channel=${read.channel}`);
    expect(body.totals).toMatchObject({ metrics: { likes: 9, views: null }, engagements: 9 });
    expect(body.topPosts[0]).toMatchObject({ engagements: 9, views: null });
  });
});

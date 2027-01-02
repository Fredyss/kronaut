import {
  type AccessScope,
  decodePublicId,
  ENGAGEMENT_METRICS,
  encodePublicId,
  POST_METRICS,
  SUMMED_METRICS,
} from '@kronaut/core';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { type KyselyPlugin, sql } from 'kysely';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  call,
  insertGrant,
  internal,
  owner,
  ownerAuth,
  SYSTEM,
  workspaceId,
} from '../../../flow/posts/testing.ts';
import { assign, newBrand } from '../../../steps/brands/testing.ts';
import type { DayRange } from '../day-range.ts';
import { type Published, publishOne, startAnalytics, stopAnalytics } from '../testing.ts';
import type { AccountFilter } from './channels.ts';
import { readSummary } from './read.ts';
import type { Summary } from './schema.ts';

type Values = Readonly<Record<string, number | null>>;

let test: TestDatabase;

async function moveTo(target: Published, at: string): Promise<void> {
  await owner.withActor(SYSTEM, (trx) =>
    trx
      .updateTable('post_destinations')
      .set({ published_at: new Date(at) })
      .where('id', '=', target.destinationId)
      .executeTakeFirstOrThrow(),
  );
}

async function observe(target: Published, values: Values, at = '2055-12-01T00:00:00Z') {
  await owner.withActor(SYSTEM, (trx) =>
    trx
      .insertInto('post_metric_snapshots')
      .values(
        Object.entries(values).map(([metric, value]) => ({
          workspace_id: workspaceId,
          destination_id: target.destinationId,
          metric,
          value: value === null ? null : String(value),
          observed_at: new Date(at),
          provider: 'fake',
          api_version: 'v-test',
        })),
      )
      .execute(),
  );
}

async function published(label: string, at: string, values: Values, channel?: string) {
  const target = await publishOne(label, channel);
  await moveTo(target, at);
  if (Object.keys(values).length > 0) await observe(target, values);
  return target;
}

async function month(range: string, auth = ownerAuth): Promise<Summary> {
  const response = await call('GET', `analytics/summary?${range}`, auth);
  expect(response.status).toBe(200);
  return (await response.json()) as Summary;
}

function counting(counts: number[]): KyselyPlugin {
  return {
    transformQuery: (args) => args.node,
    transformResult: async (args) => {
      counts.push(args.result.rows.length);
      return args.result;
    },
  };
}

function direct(range: DayRange, filter: Partial<AccountFilter>, counts: number[] = []) {
  return owner.withTenant(workspaceId, SYSTEM, (trx) =>
    readSummary(trx.withPlugin(counting(counts)), {
      workspaceId,
      range,
      showPosts: true,
      filter: {
        scope: null,
        channelId: undefined,
        brand: undefined,
        groupId: undefined,
        publishType: undefined,
        ...filter,
      },
    }),
  );
}

function destinationIds(body: Summary): string[] {
  return body.topPosts.map((post) => post.destinationId);
}

function publicIds(targets: readonly Published[]): string[] {
  return targets.map((target) => encodePublicId('destination', target.destinationId));
}

beforeAll(async () => {
  test = await startTestDatabase();
  await startAnalytics(test);
});

afterAll(async () => {
  await stopAnalytics();
  await test?.stop();
});

describe('the excerpt of a best post', () => {
  it('is the text its channel published, its own version included', async () => {
    const [own, common] = [
      await publishOne('own-version', undefined, undefined, 'Vlastný text kanála'),
      await publishOne('common-version'),
    ];
    await moveTo(own, '2025-03-10T12:00:00Z');
    await moveTo(common, '2025-03-11T12:00:00Z');
    await observe(own, { likes: 3 });
    await observe(common, { likes: 1 });
    const { topPosts } = await month('from=2025-03-01&to=2025-03-31');
    expect(topPosts.map((post) => [post.channelId, post.excerpt])).toEqual([
      [own.channel, 'Vlastný text kanála'],
      [common.channel, 'Ahoj'],
    ]);
  });
});

describe('ranking the top posts', () => {
  it('breaks a tie on engagements and views by destination id', async () => {
    const a = await published('tie a', '2055-03-10T12:00:00Z', { likes: 4, views: 10 });
    const b = await published('tie b', '2055-03-11T12:00:00Z', { likes: 4, views: 10 }, a.channel);
    const sorted = [a, b].sort((x, y) => (x.destinationId < y.destinationId ? -1 : 1));
    const body = await month('from=2055-03-01&to=2055-03-31');
    expect(destinationIds(body)).toEqual(publicIds(sorted));
  });

  it('ranks 0 engagements above none, and views-only after every engagement', async () => {
    const zero = await published('zero', '2055-04-10T12:00:00Z', { likes: 0 });
    const seen = await published('seen', '2055-04-10T12:00:00Z', { views: 5 }, zero.channel);
    const liked = await published('liked', '2055-04-10T12:00:00Z', { likes: 3 }, zero.channel);
    const viral = await published('viral', '2055-04-10T12:00:00Z', { likes: 1, views: 900 });
    const body = await month('from=2055-04-01&to=2055-04-30');
    expect(destinationIds(body)).toEqual(publicIds([liked, viral, zero, seen]));
    expect(body.topPosts.map((post) => [post.engagements, post.views])).toEqual([
      [3, null],
      [1, 900],
      [0, null],
      [null, 5],
    ]);
  });
});

describe('watch time', () => {
  it('is never added up over posts; only a post carries it', async () => {
    const long = { views: 10, watch_ms: 600_000, avg_watch_ms: 60_000 };
    const a = await published('watch a', '2055-11-10T12:00:00Z', long);
    const short = { views: 5, watch_ms: 40_000, avg_watch_ms: 8_000 };
    await published('watch b', '2055-11-11T12:00:00Z', short, a.channel);
    const body = await month('from=2055-11-01&to=2055-11-30');
    const sums = { views: 15 };
    expect(body.totals.metrics).toEqual(sums);
    expect(body.channels.find(({ channelId }) => channelId === a.channel)?.metrics).toEqual(sums);
    expect(body.topPosts.map((post) => post.metrics)).toEqual([long, short]);
  });
});

describe('a range with many destinations', () => {
  const MAY = { from: '2055-05-01', to: '2055-05-31' };
  let brandId: string;
  let dests: Published[];

  beforeAll(async () => {
    const brand = await newBrand('Busy');
    brandId = decodePublicId('brand', brand.id) ?? '';
    const channels = [(await publishOne('busy 0')).channel, (await publishOne('busy 1')).channel];
    for (const channel of channels) await assign(channel, brand);
    dests = [];
    for (let i = 0; i < 40; i++) {
      const day = `2055-05-0${1 + (i % 4)}T12:00:00Z`;
      const values = { likes: i, comments: 1, views: 1000 + i, reach: 5 };
      dests.push(await published(`busy ${i}`, day, values, channels[i % 2]));
    }
  });

  it('keeps the 10 best over the whole range, across channels and days', async () => {
    const body = await month(`from=${MAY.from}&to=${MAY.to}`);
    expect(destinationIds(body)).toEqual(publicIds(dests.slice(30).reverse()));
    expect(body.topPosts.map((post) => post.engagements)).toEqual(
      Array.from({ length: 10 }, (_, i) => 40 - i),
    );
    expect(body.totals.destinations).toBe(40);
    expect(body.channels.map((channel) => channel.destinations)).toEqual([20, 20]);
    expect(body.days.map((day) => [day.day, day.destinations])).toEqual([
      ['2055-05-01', 10],
      ['2055-05-02', 10],
      ['2055-05-03', 10],
      ['2055-05-04', 10],
    ]);
  });

  it('brings back only totals, never a row per destination or metric', async () => {
    const counts: number[] = [];
    const body = await direct(MAY, { brand: { brandId } }, counts);
    expect(body.totals.destinations).toBe(40);
    expect(body.topPosts).toHaveLength(10);
    expect(counts).toEqual([2, 1, 0, 0, 10]);
  });
});

describe('missing and null metrics', () => {
  it('counts a destination without snapshots, with null figures', async () => {
    const liked = await published('bare liked', '2055-06-10T12:00:00Z', { likes: 3 });
    const bare = await published('bare', '2055-06-11T12:00:00Z', {}, liked.channel);
    const seen = await published('bare seen', '2055-06-10T13:00:00Z', { views: 2 }, liked.channel);
    const body = await month('from=2055-06-01&to=2055-06-30');
    expect(body.channels).toHaveLength(1);
    expect(body.channels[0]).toMatchObject({
      destinations: 3,
      metrics: { likes: 3, views: 2 },
      engagements: 3,
      viewed: null,
    });
    expect(body.days).toEqual([
      { day: '2055-06-10', destinations: 2, engagements: 3, views: 2 },
      { day: '2055-06-11', destinations: 1, engagements: null, views: null },
    ]);
    expect(destinationIds(body)).toEqual(publicIds([liked, seen]));
    expect(destinationIds(body)).not.toContain(publicIds([bare])[0]);
  });

  it('keeps a metric reported as missing as null, and leaves out one never reported', async () => {
    const read = await published('nulls', '2055-07-10T12:00:00Z', { likes: 5, saves: 4 });
    await observe(read, { saves: null }, '2055-12-02T00:00:00Z');
    await published('only null', '2055-07-11T12:00:00Z', { saves: null }, read.channel);
    const body = await month('from=2055-07-01&to=2055-07-31');
    expect(body.channels[0]?.metrics).toEqual({ likes: 5, saves: null });
    expect(body.channels[0]).toMatchObject({ destinations: 2, engagements: 5, viewed: null });
    expect(body.topPosts).toHaveLength(1);
    expect(body.topPosts[0]?.metrics).toEqual({ likes: 5, saves: null });
    expect(body.topPosts[0]?.engagements).toBe(5);
  });

  it('sums several channels on one day, and a views-only channel has no viewed figures', async () => {
    const liked = await published('day liked', '2055-08-10T09:00:00Z', { likes: 2 });
    const seen = await published('day seen', '2055-08-10T20:00:00Z', { views: 7 });
    const body = await month('from=2055-08-01&to=2055-08-31');
    expect(body.days).toEqual([{ day: '2055-08-10', destinations: 2, engagements: 2, views: 7 }]);
    expect(body.channels.map((channel) => [channel.channelId, channel.engagements])).toEqual([
      [liked.channel, 2],
      [seen.channel, null],
    ]);
    expect(body.channels.map((channel) => channel.viewed)).toEqual([null, null]);
    expect(body.totals).toEqual({
      destinations: 2,
      metrics: { likes: 2, views: 7 },
      engagements: 2,
      viewed: null,
    });
  });

  it('counts only the engagement metrics, and gives channel metrics in canonical order', async () => {
    const engagement = new Set<string>(ENGAGEMENT_METRICS);
    const values = Object.fromEntries(
      [...POST_METRICS].reverse().map((metric) => [metric, engagement.has(metric) ? 1 : 100]),
    );
    await published('every metric', '2055-10-10T12:00:00Z', values);
    const body = await month('from=2055-10-01&to=2055-10-31');
    expect(body.totals.engagements).toBe(9);
    expect(body.topPosts[0]?.views).toBe(100);
    expect(Object.keys(body.channels[0]?.metrics ?? {})).toEqual([...SUMMED_METRICS]);
  });
});

describe('what a restricted reader sees', () => {
  const SEPTEMBER = { from: '2055-09-01', to: '2055-09-30' };

  async function cancelSibling(post: Published, channel: string): Promise<void> {
    const result = await owner.withActor(SYSTEM, (trx) =>
      trx
        .updateTable('post_destinations')
        .set({ state: 'canceled', state_reason: 'user_canceled', version: sql`version + 1` })
        .where('post_id', '=', internal(post.post.id))
        .where('social_account_id', '=', decodePublicId('socialAccount', channel) ?? '')
        .executeTakeFirstOrThrow(),
    );
    expect(result.numUpdatedRows).toBe(1n);
  }

  async function placeIn(channel: string): Promise<string> {
    const brand = await newBrand('Placed');
    await assign(channel, brand);
    return await owner.withActor(SYSTEM, async (trx) => {
      const { id } = await trx
        .insertInto('locations')
        .values({
          workspace_id: workspaceId,
          brand_id: decodePublicId('brand', brand.id) ?? '',
          name: 'Corner shop',
        })
        .returning('id')
        .executeTakeFirstOrThrow();
      await trx
        .updateTable('social_accounts')
        .set({ location_id: id })
        .where('id', '=', decodePublicId('socialAccount', channel) ?? '')
        .executeTakeFirstOrThrow();
      return id;
    });
  }

  it('hides a post whose canceled sibling sits on a channel outside the scope', async () => {
    const outside = (await publishOne('outside')).channel;
    const shared = await publishOne('shared', undefined, outside);
    await moveTo(shared, '2055-09-10T12:00:00Z');
    await observe(shared, { likes: 6 });
    await cancelSibling(shared, outside);
    const plain = await published('plain', '2055-09-11T12:00:00Z', { likes: 1 }, shared.channel);
    const key = await insertGrant({ scopes: ['analytics:read'], accounts: [shared.channel] });
    const body = await month(`from=${SEPTEMBER.from}&to=${SEPTEMBER.to}`, key);
    expect(body.totals.destinations).toBe(1);
    expect(destinationIds(body)).toEqual(publicIds([plain]));
    const all = await month(`from=${SEPTEMBER.from}&to=${SEPTEMBER.to}&channel=${shared.channel}`);
    expect(all.totals.destinations).toBe(2);
  });

  it('gives a location-scoped reader only the channels of its location', async () => {
    const placed = await published('placed', '2055-09-20T12:00:00Z', { likes: 2 });
    const location = await placeIn(placed.channel);
    const scope: AccessScope = { brandIds: [], locationIds: [location], socialAccountIds: [] };
    const body = await direct(SEPTEMBER, { scope });
    expect(body.channels.map((channel) => channel.channelId)).toEqual([placed.channel]);
    expect(destinationIds(body)).toEqual(publicIds([placed]));
  });
});

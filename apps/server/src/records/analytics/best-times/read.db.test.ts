import { decodePublicId } from '@kronaut/core';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { Temporal } from 'temporal-polyfill';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type * as z from 'zod';
import {
  type Auth,
  accountB,
  call,
  insertAccount,
  insertGrant,
  internal,
  owner,
  ownerAuth,
  SYSTEM,
  TZ,
  viewerAuth,
  workspaceId,
} from '../../../flow/posts/testing.ts';
import { type Published, publishOne, startAnalytics, stopAnalytics } from '../testing.ts';
import type { BestTimes } from './read.ts';

type Body = { readonly bestTimes: z.output<typeof BestTimes> | null };

const REPORTS = 'pinterest';
const today = Temporal.Now.zonedDateTimeISO(TZ).toPlainDate();
const monday = today.subtract({ days: 13 + today.dayOfWeek });
const WEEKS = 20;

let test: TestDatabase;
let channel: string;
let shared: Published;
const evenings: Published[] = [];

function localTime(weeksBack: number, day: number, hour: number): Temporal.Instant {
  const date = monday.subtract({ weeks: weeksBack }).add({ days: day });
  return date.toZonedDateTime({ timeZone: TZ, plainTime: { hour, minute: 20 } }).toInstant();
}

// The days move, so that neither hour is tied to a day of the week.
const eveningOf = (week: number) => localTime(week, (week * 3) % 5, 18);

type Metric = 'views' | 'likes' | 'comments' | 'shares';
type Counts = readonly (readonly [hours: number, value: number, metric?: Metric])[];
const WEEK = 7 * 24;

const usual = (views: number): Counts => [
  [1, 1],
  [WEEK, views],
  [9 * 24, 1_000_000 - views],
];

async function counted(target: Published, at: Temporal.Instant, counts: Counts, weekRead = true) {
  const after = (hours: number) => new Date(at.add({ hours }).epochMilliseconds);
  const origin = { provider: REPORTS, api_version: 'v-test' };
  const ids = { workspace_id: workspaceId, destination_id: target.destinationId };
  await owner.withActor(SYSTEM, async (trx) => {
    await trx
      .updateTable('post_destinations')
      .set({ published_at: after(0) })
      .where('id', '=', target.destinationId)
      .execute();
    await trx
      .insertInto('post_metric_snapshots')
      .values(
        counts.map(([hours, value, metric = 'views']) => ({
          ...{ ...ids, ...origin, metric, value },
          observed_at: after(hours),
        })),
      )
      .execute();
    await trx
      .updateTable('destination_metric_pulls')
      .set({ week_read_at: weekRead ? after(WEEK) : null })
      .where('destination_id', '=', target.destinationId)
      .execute();
  });
}

const measured = (target: Published, at: Temporal.Instant, views: number) =>
  counted(target, at, usual(views));

async function bestTimes(id: string = channel, auth: Auth = ownerAuth) {
  const response = await call('GET', `channels/${id}/metrics`, auth);
  expect(response.status).toBe(200);
  return ((await response.json()) as Body).bestTimes;
}

function setDeleted(target: Published, at: Date | null) {
  return owner.withActor(SYSTEM, (trx) =>
    trx
      .updateTable('posts')
      .set({ deleted_at: at })
      .where('id', '=', internal(target.post.id))
      .execute(),
  );
}

function setProvider(id: string, provider: string) {
  return owner.withActor(SYSTEM, (trx) =>
    trx
      .updateTable('social_accounts')
      .set({ provider })
      .where('id', '=', decodePublicId('socialAccount', id) ?? '')
      .execute(),
  );
}

beforeAll(async () => {
  test = await startTestDatabase();
  await startAnalytics(test);
  channel = await insertAccount('timed');
  for (let week = 0; week < WEEKS; week++) {
    const evening = await publishOne('evening', channel);
    await measured(evening, eveningOf(week), 300);
    evenings.push(evening);
    await measured(await publishOne('morning', channel), localTime(week, (week * 2) % 5, 9), 100);
  }
  shared = await publishOne('shared', channel, accountB);
  await measured(shared, localTime(7, 1, 9), 100);
  await setProvider(channel, REPORTS);
});

afterAll(async () => {
  await stopAnalytics();
  await test?.stop();
});

describe('best times to post', () => {
  it('names the hour that did better, in the workspace time zone and by the count of the first week', async () => {
    const best = await bestTimes(channel, viewerAuth);
    expect(best).toEqual({
      timezone: TZ,
      measure: 'views',
      posts: 41,
      postsNeeded: 20,
      times: [
        { days: 'weekdays', hour: 18, minute: 20, posts: 20, ratio: 3, nextAt: expect.any(String) },
      ],
    });
    const next = Temporal.Instant.from(best?.times[0]?.nextAt ?? '');
    expect(Temporal.Instant.compare(next, Temporal.Now.instant())).toBe(1);
    expect(next.toZonedDateTimeISO(TZ)).toMatchObject({ hour: 18, minute: 20 });
  });

  it('counts a post on two channels only for a key that may read both', async () => {
    const scopes = ['analytics:read'];
    const one = await insertGrant({ scopes, accounts: [channel] });
    const both = await insertGrant({ scopes, accounts: [channel, accountB] });
    expect(await bestTimes(channel, one)).toMatchObject({ posts: 40 });
    expect(await bestTimes(channel, both)).toMatchObject({ posts: 41 });
  });

  it('leaves out a deleted post', async () => {
    await setDeleted(shared, new Date());
    expect(await bestTimes()).toMatchObject({ posts: 40 });
    await setDeleted(shared, null);
  });

  it('leaves out a post whose first week is not over and one older than the last 180 days', async () => {
    const [recent, old] = evenings;
    if (recent === undefined || old === undefined) throw new Error('no evening posts');
    const publishedAt = (target: Published, at: Temporal.Instant) =>
      owner.withActor(SYSTEM, (trx) =>
        trx
          .updateTable('post_destinations')
          .set({ published_at: new Date(at.epochMilliseconds) })
          .where('id', '=', target.destinationId)
          .execute(),
      );
    const now = Temporal.Now.instant();
    await publishedAt(recent, now.subtract({ hours: 7 * 24 }));
    expect(await bestTimes()).toMatchObject({ posts: 40 });
    await publishedAt(old, now.subtract({ hours: 189 * 24 }));
    expect(await bestTimes()).toMatchObject({ posts: 39 });
    await publishedAt(recent, eveningOf(0));
    await publishedAt(old, eveningOf(1));
  });

  it('counts a post only when its first week was read in time', async () => {
    const at = localTime(1, 3, 15);
    const own = await insertAccount('age');
    const extra = async (counts: Counts, weekRead: boolean) => {
      await setProvider(own, 'fake');
      await counted(await publishOne('age', own), at, counts, weekRead);
      await setProvider(own, REPORTS);
      return (await bestTimes(own))?.posts;
    };
    const late: Counts = [
      [1, 5],
      [20 * 24, 100],
    ];
    expect(await extra(late, false)).toBe(0);
    expect(await extra([[1, 5]], false)).toBe(0);
    expect(await extra([[1, 5]], true)).toBe(1);
    expect(await extra(late, true)).toBe(2);
  });

  it('compares engagements by the metrics all posts report, not by how many they report', async () => {
    const own = await insertAccount('metrics');
    const add = async (at: Temporal.Instant, counts: Counts) =>
      counted(await publishOne('metrics', own), at, counts);
    for (let week = 0; week < WEEKS; week++) {
      await add(localTime(week, (week * 2) % 5, 9), [[1, 10, 'likes']]);
      await add(eveningOf(week), [
        [1, 10, 'likes'],
        [1, 90, 'shares'],
      ]);
    }
    await setProvider(own, REPORTS);
    expect(await bestTimes(own)).toMatchObject({ measure: 'engagements', posts: 40, times: [] });
  });

  it('is null for YouTube, whose rules forbid new numbers made from its own', async () => {
    await setProvider(channel, 'youtube');
    expect(await bestTimes()).toBeNull();
    await setProvider(channel, REPORTS);
  });

  it('is null for a network that reports no numbers', async () => {
    expect(await bestTimes(accountB)).toBeNull();
  });
});

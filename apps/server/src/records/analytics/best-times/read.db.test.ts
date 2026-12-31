import { decodePublicId } from '@kronaut/core';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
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
  const channelId = decodePublicId('socialAccount', id) ?? '';
  return owner.withActor(SYSTEM, async (trx) => {
    await sql`set local session_replication_role = replica`.execute(trx);
    await trx
      .updateTable('social_accounts')
      .set({ provider })
      .where('id', '=', channelId)
      .execute();
    await trx
      .updateTable('post_destinations')
      .set({ provider })
      .where('social_account_id', '=', channelId)
      .execute();
  });
}

// Copies one published post to every hour from 8 to 22 of the weekdays of six months, 18:00 with three times the views.
async function postAllDay(seed: Published) {
  await owner.withActor(SYSTEM, async (trx) => {
    await sql`set local session_replication_role = replica`.execute(trx);
    await sql`
      WITH plan AS MATERIALIZED (
        SELECT gen_random_uuid() AS post, gen_random_uuid() AS dest, hour,
               (current_date - back + make_interval(hours => hour)) AT TIME ZONE ${TZ} AS at,
               CASE hour WHEN 18 THEN 300 ELSE 100 END + (back * 7 + hour) % 11 AS views
          FROM generate_series(10, 180) back, generate_series(8, 22) hour
         WHERE extract(isodow FROM current_date - back) < 6
      ), seed AS (
        SELECT d AS dest, p AS post, r AS pull
          FROM post_destinations d
          JOIN posts p ON p.workspace_id = d.workspace_id AND p.id = d.post_id
          JOIN destination_metric_pulls r ON r.workspace_id = d.workspace_id AND r.destination_id = d.id
         WHERE d.id = ${seed.destinationId}
      ), new_posts AS (
        INSERT INTO posts SELECT c.* FROM plan, seed,
          jsonb_populate_record(seed.post, jsonb_build_object('id', plan.post)) c
      ), new_destinations AS (
        INSERT INTO post_destinations SELECT c.* FROM plan, seed,
          jsonb_populate_record(seed.dest, jsonb_build_object(
            'id', plan.dest, 'post_id', plan.post, 'published_at', plan.at, 'remote_id', plan.dest)) c
      ), new_pulls AS (
        INSERT INTO destination_metric_pulls SELECT c.* FROM plan, seed,
          jsonb_populate_record(seed.pull, jsonb_build_object(
            'destination_id', plan.dest, 'week_read_at', plan.at + interval '169 hours')) c
      )
      INSERT INTO post_metric_snapshots
        (workspace_id, destination_id, metric, value, observed_at, provider, api_version)
      SELECT ${workspaceId}, dest, 'views', views, at + interval '168 hours', ${REPORTS}, 'v-test' FROM plan
    `.execute(trx);
  });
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

  it('draws whole days from three months and more for a channel with 15 posts a day', async () => {
    const busy = await insertAccount('busy');
    await postAllDay(await publishOne('busy', busy));
    await setProvider(busy, REPORTS);
    const best = await bestTimes(busy);
    expect(best?.posts).toBe(1000);
    expect(best?.times).toMatchObject([{ days: 'weekdays', hour: 18 }]);
    expect([66, 67]).toContain(best?.times[0]?.posts);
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

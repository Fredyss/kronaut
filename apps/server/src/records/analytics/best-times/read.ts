import { type AccessScope, ENGAGEMENT_METRICS, toDate } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import { Temporal } from 'temporal-polyfill';
import * as z from 'zod';
import { visibleIn } from '../../../access/post-access/reads.ts';
import { DAY_KINDS, MEASURES, type MeasuredPost, POSTS_NEEDED, rankTimes } from './rank.ts';

const DAYS_BACK = 180;
const WEEK_HOURS = 7 * 24;
// The read after a week has come in by then, so every post is compared at the same age.
const SETTLED_DAYS = 8;
const MOST_POSTS = 1000;

const Count = z.number().int().nonnegative();

export const BestTimes = z.object({
  timezone: z.string(),
  measure: z.enum(MEASURES),
  posts: Count,
  postsNeeded: Count,
  times: z.array(
    z.object({
      days: z.enum(DAY_KINDS),
      hour: z.number().int().min(0).max(23),
      minute: z.number().int().min(0).max(59),
      posts: Count,
      ratio: z.number().positive(),
      nextAt: z.iso.datetime(),
    }),
  ),
});

export interface BestTimesRequest {
  readonly workspaceId: string;
  readonly accountId: string;
  readonly pullHours: readonly number[];
  readonly scope: AccessScope | null;
  readonly now: Temporal.Instant;
}

function hoursAfter(hours: number) {
  return sql<Date>`dest.published_at + make_interval(hours => ${hours})`;
}

function settledPosts(trx: TenantDb, request: BestTimesRequest) {
  const { workspaceId, accountId, pullHours, scope, now } = request;
  const weekRead = pullHours.findLastIndex((hours) => hours <= WEEK_HOURS);
  const daysAgo = (days: number) => toDate(now.subtract({ hours: 24 * days }));
  const query = trx
    .selectFrom('post_destinations as d')
    .innerJoin('posts as p', (join) =>
      join.onRef('p.workspace_id', '=', 'd.workspace_id').onRef('p.id', '=', 'd.post_id'),
    )
    .innerJoin('destination_metric_pulls as r', (join) =>
      join.onRef('r.workspace_id', '=', 'd.workspace_id').onRef('r.destination_id', '=', 'd.id'),
    )
    .select(['d.id', 'd.published_at', 'd.publish_type'])
    .where('r.step', '>', weekRead)
    .where('d.workspace_id', '=', workspaceId)
    .where('d.social_account_id', '=', accountId)
    .where('d.state', '=', sql.lit('published'))
    .where('d.published_at', '>=', daysAgo(DAYS_BACK + SETTLED_DAYS))
    .where('d.published_at', '<=', daysAgo(SETTLED_DAYS))
    .where('p.deleted_at', 'is', null)
    .orderBy('d.published_at', 'desc')
    .limit(MOST_POSTS);
  return scope === null ? query : query.where(visibleIn(scope));
}

async function measuredPosts(trx: TenantDb, request: BestTimesRequest): Promise<MeasuredPost[]> {
  const rows = await trx
    .with('dest', () => settledPosts(trx, request))
    .with('settled', (qb) =>
      qb
        .selectFrom('post_metric_snapshots as s')
        .innerJoin('dest', 'dest.id', 's.destination_id')
        .distinctOn(['s.destination_id', 's.metric'])
        .select(['s.destination_id', 's.metric', 's.value'])
        .where('s.workspace_id', '=', request.workspaceId)
        .where('s.observed_at', '<=', hoursAfter(24 * SETTLED_DAYS))
        .orderBy('s.destination_id')
        .orderBy('s.metric')
        .orderBy('s.observed_at', 'desc'),
    )
    // Only changes are stored. A change after the first week with no row from the week read means that read came late or never, and an older count would stand in for it.
    .with('unread', (qb) =>
      qb
        .selectFrom('post_metric_snapshots as s')
        .innerJoin('dest', 'dest.id', 's.destination_id')
        .select('s.destination_id')
        .where('s.workspace_id', '=', request.workspaceId)
        .where('s.observed_at', '>=', hoursAfter(WEEK_HOURS))
        .groupBy(['s.destination_id', 'dest.published_at'])
        .having((eb) => eb(eb.fn.min('s.observed_at'), '>', hoursAfter(24 * SETTLED_DAYS))),
    )
    .selectFrom('dest')
    .innerJoin('settled', 'settled.destination_id', 'dest.id')
    .select((eb) => [
      'dest.published_at',
      'dest.publish_type',
      eb.fn.max('settled.value').filterWhere('settled.metric', '=', 'views').as('views'),
      eb.fn
        .sum('settled.value')
        .filterWhere('settled.metric', 'in', ENGAGEMENT_METRICS)
        .as('engagements'),
    ])
    .where('dest.id', 'not in', (eb) => eb.selectFrom('unread').select('unread.destination_id'))
    .groupBy(['dest.id', 'dest.published_at', 'dest.publish_type'])
    .execute();
  const count = (value: string | number | bigint | null) => (value === null ? null : Number(value));
  return rows.flatMap((row) =>
    row.published_at === null
      ? []
      : [
          {
            publishedAt: Temporal.Instant.fromEpochMilliseconds(row.published_at.getTime()),
            publishType: row.publish_type,
            views: count(row.views),
            engagements: count(row.engagements),
          },
        ],
  );
}

export async function readBestTimes(
  trx: TenantDb,
  request: BestTimesRequest,
): Promise<z.output<typeof BestTimes>> {
  const { timezone } = await trx
    .selectFrom('workspaces')
    .select('timezone')
    .where('id', '=', request.workspaceId)
    .executeTakeFirstOrThrow();
  const posts = await measuredPosts(trx, request);
  const { times, ...rest } = rankTimes(posts, { timezone, now: request.now });
  return {
    timezone,
    ...rest,
    postsNeeded: POSTS_NEEDED,
    times: times.map((time) => ({ ...time, nextAt: time.nextAt.toString() })),
  };
}

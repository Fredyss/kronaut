import { type AccessScope, ENGAGEMENT_METRICS, toDate } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import { Temporal } from 'temporal-polyfill';
import * as z from 'zod';
import { visibleIn } from '../../../access/post-access/reads.ts';
import { DAY_KINDS, MEASURES, type MeasuredPost, POSTS_NEEDED, rankTimes } from './rank.ts';

const DAYS_BACK = 90;
// The read after seven days has come in by then, so every post is compared at the same age.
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
      posts: Count,
      ratio: z.number().positive(),
      nextAt: z.iso.datetime(),
    }),
  ),
});

export interface BestTimesRequest {
  readonly workspaceId: string;
  readonly accountId: string;
  readonly scope: AccessScope | null;
  readonly now: Temporal.Instant;
}

function settledPosts(trx: TenantDb, { workspaceId, accountId, scope, now }: BestTimesRequest) {
  const daysAgo = (days: number) => toDate(now.subtract({ hours: 24 * days }));
  const query = trx
    .selectFrom('post_destinations as d')
    .innerJoin('posts as p', (join) =>
      join.onRef('p.workspace_id', '=', 'd.workspace_id').onRef('p.id', '=', 'd.post_id'),
    )
    .select(['d.id', 'd.published_at', 'd.publish_type'])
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
        .where(
          sql<boolean>`s.observed_at <= dest.published_at + make_interval(hours => ${24 * SETTLED_DAYS})`,
        )
        .orderBy('s.destination_id')
        .orderBy('s.metric')
        .orderBy('s.observed_at', 'desc'),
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

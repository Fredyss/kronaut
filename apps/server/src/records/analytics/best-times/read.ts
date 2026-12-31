import { type AccessScope, ENGAGEMENT_METRICS, toDate } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import { Temporal } from 'temporal-polyfill';
import * as z from 'zod';
import { visibleIn } from '../../../access/post-access/reads.ts';
import { type Counts, engagementsOf } from './engagements.ts';
import { DAY_KINDS, MEASURES, type MeasuredPost, POSTS_NEEDED, rankTimes } from './rank.ts';
import { SETTLED_HOURS } from './week-read.ts';

const DAYS_BACK = 180;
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
  readonly scope: AccessScope | null;
  readonly now: Temporal.Instant;
}

interface Zoned extends BestTimesRequest {
  readonly timezone: string;
}

function settledPosts(trx: TenantDb, request: Zoned) {
  const { workspaceId, accountId, scope, now, timezone } = request;
  const ago = (hours: number) => toDate(now.subtract({ hours }));
  const query = trx
    .selectFrom('post_destinations as d')
    .innerJoin('posts as p', (join) =>
      join.onRef('p.workspace_id', '=', 'd.workspace_id').onRef('p.id', '=', 'd.post_id'),
    )
    .innerJoin('destination_metric_pulls as r', (join) =>
      join.onRef('r.workspace_id', '=', 'd.workspace_id').onRef('r.destination_id', '=', 'd.id'),
    )
    .select(['d.id', 'd.published_at', 'd.publish_type', 'r.week_read_at'])
    .where('r.week_read_at', 'is not', null)
    .where('d.workspace_id', '=', workspaceId)
    .where('d.social_account_id', '=', accountId)
    .where('d.state', '=', sql.lit('published'))
    .where('d.published_at', '>=', ago(24 * DAYS_BACK + SETTLED_HOURS))
    .where('d.published_at', '<=', ago(SETTLED_HOURS))
    .where('p.deleted_at', 'is', null)
    // Whole days drawn from all the time: the newest posts of a busy channel would not reach back three months, and single posts would lose how many went out that day.
    .orderBy(sql`md5((d.published_at AT TIME ZONE ${timezone})::date::text)`)
    .orderBy('d.published_at')
    .limit(MOST_POSTS);
  return scope === null ? query : query.where(visibleIn(scope));
}

async function measuredPosts(trx: TenantDb, request: Zoned): Promise<MeasuredPost[]> {
  const rows = await trx
    .with('dest', () => settledPosts(trx, request))
    .with('settled', (qb) =>
      qb
        .selectFrom('post_metric_snapshots as s')
        .innerJoin('dest', 'dest.id', 's.destination_id')
        .distinctOn(['s.destination_id', 's.metric'])
        .select(['s.destination_id', 's.metric', 's.value'])
        .where('s.workspace_id', '=', request.workspaceId)
        .whereRef('s.observed_at', '<=', 'dest.week_read_at')
        .orderBy('s.destination_id')
        .orderBy('s.metric')
        .orderBy('s.observed_at', 'desc'),
    )
    .selectFrom('dest')
    .innerJoin('settled', 'settled.destination_id', 'dest.id')
    .select([
      'dest.published_at',
      'dest.publish_type',
      sql<Counts>`jsonb_object_agg(settled.metric, settled.value)`.as('counts'),
    ])
    .where('settled.metric', 'in', ['views', ...ENGAGEMENT_METRICS])
    .where('settled.value', 'is not', null)
    .groupBy(['dest.id', 'dest.published_at', 'dest.publish_type'])
    .execute();
  const posts = rows.flatMap(({ published_at, publish_type, counts }) =>
    published_at === null
      ? []
      : [
          {
            publishedAt: Temporal.Instant.fromEpochMilliseconds(published_at.getTime()),
            publishType: publish_type,
            counts,
          },
        ],
  );
  const engagements = engagementsOf(posts);
  return posts.map((post) => ({
    ...post,
    views: post.counts.views ?? null,
    engagements: engagements(post),
  }));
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
  const posts = await measuredPosts(trx, { ...request, timezone });
  const { times, ...rest } = rankTimes(posts, { timezone, now: request.now });
  return {
    timezone,
    ...rest,
    postsNeeded: POSTS_NEEDED,
    times: times.map((time) => ({ ...time, nextAt: time.nextAt.toString() })),
  };
}

import { ENGAGEMENT_METRICS, toDate } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import { Temporal } from 'temporal-polyfill';
import { visibleIn } from '../../../access/post-access/reads.ts';
import type { DayRange } from '../day-range.ts';
import type { SummaryScope } from './channels.ts';
import { TOP_POSTS } from './schema.ts';

function bounds(range: DayRange) {
  const start = (day: Temporal.PlainDate) => toDate(day.toZonedDateTime('UTC').toInstant());
  return {
    from: start(Temporal.PlainDate.from(range.from)),
    until: start(Temporal.PlainDate.from(range.to).add({ days: 1 })),
  };
}

function scoredDestinations(
  trx: TenantDb,
  { workspaceId, scope, accountIds, range }: SummaryScope,
) {
  const { from, until } = bounds(range);
  return trx
    .with('dest', (qb) => {
      const query = qb
        .selectFrom('post_destinations as d')
        .innerJoin('posts as p', (join) =>
          join.onRef('p.workspace_id', '=', 'd.workspace_id').onRef('p.id', '=', 'd.post_id'),
        )
        .select(['d.id', 'd.post_id', 'd.social_account_id', 'd.published_at', 'd.remote_url'])
        .where('d.workspace_id', '=', workspaceId)
        .where('d.state', '=', 'published')
        .where('d.published_at', '>=', from)
        .where('d.published_at', '<', until)
        .where('d.social_account_id', 'in', accountIds)
        .where('p.deleted_at', 'is', null);
      return scope === null ? query : query.where(visibleIn(scope));
    })
    .with('latest', (qb) =>
      qb
        .selectFrom('post_metric_snapshots as s')
        .innerJoin('dest', 'dest.id', 's.destination_id')
        .distinctOn(['s.destination_id', 's.metric'])
        .select(['s.destination_id', 's.metric', 's.value', 'dest.social_account_id'])
        .where('s.workspace_id', '=', workspaceId)
        .orderBy('s.destination_id')
        .orderBy('s.metric')
        .orderBy('s.observed_at', 'desc'),
    )
    .with('scored', (qb) =>
      qb
        .selectFrom('dest')
        .leftJoin('latest', 'latest.destination_id', 'dest.id')
        .select((eb) => [
          'dest.id',
          'dest.post_id',
          'dest.social_account_id',
          'dest.published_at',
          'dest.remote_url',
          eb.fn
            .sum<string | null>('latest.value')
            .filterWhere('latest.metric', 'in', [...ENGAGEMENT_METRICS])
            .as('engagements'),
          eb.fn
            .max<string | null>('latest.value')
            .filterWhere('latest.metric', '=', 'views')
            .as('views'),
        ])
        .groupBy([
          'dest.id',
          'dest.post_id',
          'dest.social_account_id',
          'dest.published_at',
          'dest.remote_url',
        ]),
    );
}

export async function channelTotals(trx: TenantDb, scope: SummaryScope) {
  return await scoredDestinations(trx, scope)
    .selectFrom('scored')
    .select((eb) => [
      'scored.social_account_id',
      eb.fn.countAll<string>().as('destinations'),
      eb.fn.sum<string | null>('scored.engagements').as('engagements'),
      eb.fn
        .sum<string | null>('scored.engagements')
        .filterWhere('scored.views', 'is not', null)
        .as('viewed_engagements'),
      eb.fn
        .sum<string | null>('scored.views')
        .filterWhere('scored.engagements', 'is not', null)
        .as('viewed_views'),
    ])
    .groupBy('scored.social_account_id')
    .execute();
}

export async function channelMetricSums(trx: TenantDb, scope: SummaryScope) {
  return await scoredDestinations(trx, scope)
    .selectFrom('latest')
    .select((eb) => [
      'latest.social_account_id',
      'latest.metric',
      eb.fn.sum<string | null>('latest.value').as('value'),
    ])
    .groupBy(['latest.social_account_id', 'latest.metric'])
    .execute();
}

const PUBLISHED_DAY = sql<string>`to_char(scored.published_at AT TIME ZONE 'UTC', 'YYYY-MM-DD')`;

export async function dayTotals(trx: TenantDb, scope: SummaryScope) {
  return await scoredDestinations(trx, scope)
    .selectFrom('scored')
    .select((eb) => [
      PUBLISHED_DAY.as('day'),
      eb.fn.countAll<string>().as('destinations'),
      eb.fn.sum<string | null>('scored.engagements').as('engagements'),
      eb.fn.sum<string | null>('scored.views').as('views'),
    ])
    .groupBy(PUBLISHED_DAY)
    .orderBy(PUBLISHED_DAY)
    .execute();
}

export async function topDestinations(trx: TenantDb, scope: SummaryScope) {
  return await scoredDestinations(trx, scope)
    .selectFrom('scored')
    .select([
      'scored.id',
      'scored.post_id',
      'scored.social_account_id',
      'scored.published_at',
      'scored.remote_url',
      'scored.engagements',
      'scored.views',
    ])
    .where((eb) =>
      eb.or([eb('scored.engagements', 'is not', null), eb('scored.views', 'is not', null)]),
    )
    .orderBy(sql`scored.engagements desc nulls last`)
    .orderBy(sql`scored.views desc nulls last`)
    .orderBy('scored.id')
    .limit(TOP_POSTS)
    .$narrowType<{ published_at: Date }>()
    .execute();
}

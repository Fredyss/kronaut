import { ENGAGEMENT_METRICS, SUMMED_METRICS } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import type { SummaryScope } from './channels.ts';
import { destCte, latestCte } from './posts.ts';
import { TOP_POSTS } from './schema.ts';

type Metrics = Record<string, number | null>;

export interface AggregateRow {
  channels: {
    a: string;
    n: number;
    e: number | null;
    ve: number | null;
    vv: number | null;
    m: Metrics;
  }[];
  days: { day: string; n: number; e: number | null; v: number | null }[];
  top: {
    id: string;
    post: string;
    a: string;
    at: number;
    url: string | null;
    e: number | null;
    v: number | null;
    m: Metrics;
  }[];
}

function withScored(trx: TenantDb, scope: SummaryScope) {
  return trx
    .with('dest', (qb) => destCte(qb, scope))
    .with('latest', (qb) => latestCte(qb, scope.workspaceId))
    .with('scored', (qb) =>
      qb
        .selectFrom('dest')
        .leftJoin('latest', 'latest.destination_id', 'dest.id')
        .select((eb) => [
          'dest.id',
          'dest.social_account_id',
          'dest.published_at',
          eb.fn
            .sum('latest.value')
            .filterWhere('latest.metric', 'in', ENGAGEMENT_METRICS)
            .as('engagements'),
          eb.fn.max('latest.value').filterWhere('latest.metric', '=', 'views').as('views'),
        ])
        .groupBy(['dest.id', 'dest.social_account_id', 'dest.published_at']),
    );
}

function withChannelMetrics(trx: TenantDb, scope: SummaryScope) {
  return withScored(trx, scope).with('chm', (qb) =>
    qb
      .selectFrom(
        qb
          .selectFrom('latest')
          .select((eb) => ['social_account_id', 'metric', eb.fn.sum('value').as('v')])
          .where('metric', 'in', SUMMED_METRICS)
          .groupBy(['social_account_id', 'metric'])
          .as('x'),
      )
      .select(['x.social_account_id', sql<Metrics>`jsonb_object_agg(x.metric, x.v)`.as('m')])
      .groupBy('x.social_account_id'),
  );
}

function withTop(trx: TenantDb, scope: SummaryScope) {
  return withChannelMetrics(trx, scope)
    .with('top', (qb) =>
      qb
        .selectFrom('scored')
        .select(['id', 'social_account_id', 'published_at', 'engagements', 'views'])
        .where((eb) => eb.or([eb('engagements', 'is not', null), eb('views', 'is not', null)]))
        .orderBy('engagements', (ob) => ob.desc().nullsLast())
        .orderBy('views', (ob) => ob.desc().nullsLast())
        .orderBy('id')
        .limit(TOP_POSTS),
    )
    .with('topm', (qb) =>
      qb
        .selectFrom('top')
        .leftJoin('latest', 'latest.destination_id', 'top.id')
        .select([
          'top.id',
          sql<Metrics>`jsonb_object_agg(latest.metric, latest.value)
            FILTER (WHERE latest.metric IS NOT NULL)`.as('m'),
        ])
        .groupBy('top.id'),
    );
}

const channelsJson = sql<AggregateRow['channels']>`(
  SELECT COALESCE(jsonb_agg(jsonb_build_object(
    'a', c.social_account_id, 'n', c.n, 'e', c.e, 've', c.ve, 'vv', c.vv,
    'm', COALESCE(chm.m, '{}'::jsonb))), '[]'::jsonb)
  FROM (SELECT social_account_id, COUNT(*) AS n, SUM(engagements) AS e,
               SUM(engagements) FILTER (WHERE views IS NOT NULL) AS ve,
               SUM(views) FILTER (WHERE engagements IS NOT NULL) AS vv
        FROM scored GROUP BY social_account_id) c
  LEFT JOIN chm ON chm.social_account_id = c.social_account_id)`;

const daysJson = sql<AggregateRow['days']>`(
  SELECT COALESCE(jsonb_agg(jsonb_build_object('day', x.day, 'n', x.n, 'e', x.e, 'v', x.v)
                            ORDER BY x.day), '[]'::jsonb)
  FROM (SELECT to_char(published_at AT TIME ZONE 'UTC', 'YYYY-MM-DD') AS day,
               COUNT(*) AS n, SUM(engagements) AS e, SUM(views) AS v
        FROM scored GROUP BY 1) x)`;

function topJson(workspaceId: string) {
  return sql<AggregateRow['top']>`(
    SELECT COALESCE(jsonb_agg(jsonb_build_object(
      'id', t.id, 'post', pd.post_id, 'a', t.social_account_id,
      'at', floor(extract(epoch FROM t.published_at) * 1000)::bigint,
      'url', pd.remote_url, 'e', t.engagements, 'v', t.views,
      'm', COALESCE(tm.m, '{}'::jsonb))
      ORDER BY t.engagements DESC NULLS LAST, t.views DESC NULLS LAST, t.id), '[]'::jsonb)
    FROM top t
    JOIN post_destinations pd ON pd.workspace_id = ${workspaceId} AND pd.id = t.id
    LEFT JOIN topm tm ON tm.id = t.id)`;
}

export async function readAggregate(trx: TenantDb, scope: SummaryScope): Promise<AggregateRow> {
  return await withTop(trx, scope)
    .selectNoFrom([
      channelsJson.as('channels'),
      daysJson.as('days'),
      topJson(scope.workspaceId).as('top'),
    ])
    .executeTakeFirstOrThrow();
}

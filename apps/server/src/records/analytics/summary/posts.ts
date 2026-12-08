import { toDate } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import { Temporal } from 'temporal-polyfill';
import { visibleIn } from '../../../access/post-access/reads.ts';
import type { DayRange } from '../day-range.ts';
import type { SummaryScope } from './channels.ts';

function bounds(range: DayRange) {
  const start = (day: Temporal.PlainDate) => toDate(day.toZonedDateTime('UTC').toInstant());
  return {
    from: start(Temporal.PlainDate.from(range.from)),
    until: start(Temporal.PlainDate.from(range.to).add({ days: 1 })),
  };
}

export async function destinationMetricRows(
  trx: TenantDb,
  { workspaceId, scope, accountIds, range }: SummaryScope,
) {
  const { from, until } = bounds(range);
  return await trx
    .with('dest', (qb) => {
      const query = qb
        .selectFrom('post_destinations as d')
        .innerJoin('posts as p', (join) =>
          join.onRef('p.workspace_id', '=', 'd.workspace_id').onRef('p.id', '=', 'd.post_id'),
        )
        .select(['d.id', 'd.post_id', 'd.social_account_id', 'd.published_at', 'd.remote_url'])
        .where('d.workspace_id', '=', workspaceId)
        .where('d.state', '=', sql.lit('published'))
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
        .select(['s.destination_id', 's.metric', 's.value'])
        .where('s.workspace_id', '=', workspaceId)
        .orderBy('s.destination_id')
        .orderBy('s.metric')
        .orderBy('s.observed_at', 'desc'),
    )
    .selectFrom('dest')
    .leftJoin('latest', 'latest.destination_id', 'dest.id')
    .select([
      'dest.id',
      'dest.post_id',
      'dest.social_account_id',
      'dest.published_at',
      'dest.remote_url',
      'latest.metric',
      'latest.value',
    ])
    .$narrowType<{ published_at: Date }>()
    .execute();
}

export type DestinationMetricRow = Awaited<ReturnType<typeof destinationMetricRows>>[number];

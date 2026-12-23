import { toDate } from '@kronaut/core';
import type { DB } from '@kronaut/db';
import { type QueryCreator, sql } from 'kysely';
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

export function destCte(
  qb: QueryCreator<DB>,
  { workspaceId, scope, accountIds, range, publishType }: SummaryScope,
) {
  const { from, until } = bounds(range);
  let query = qb
    .selectFrom('post_destinations as d')
    .innerJoin('posts as p', (join) =>
      join.onRef('p.workspace_id', '=', 'd.workspace_id').onRef('p.id', '=', 'd.post_id'),
    )
    .select(['d.id', 'd.social_account_id', 'd.published_at'])
    .where('d.workspace_id', '=', workspaceId)
    .where('d.state', '=', sql.lit('published'))
    .where('d.published_at', '>=', from)
    .where('d.published_at', '<', until)
    .where('d.social_account_id', 'in', accountIds)
    .where('p.deleted_at', 'is', null);
  if (publishType !== undefined) query = query.where('d.publish_type', '=', publishType);
  return scope === null ? query : query.where(visibleIn(scope));
}

type DestRow = { id: string; social_account_id: string; published_at: Date | null };

export function latestCte(qb: QueryCreator<DB & { dest: DestRow }>, workspaceId: string) {
  return qb
    .selectFrom('post_metric_snapshots as s')
    .innerJoin('dest', 'dest.id', 's.destination_id')
    .distinctOn(['s.destination_id', 's.metric'])
    .select(['s.destination_id', 'dest.social_account_id', 's.metric', 's.value'])
    .where('s.workspace_id', '=', workspaceId)
    .orderBy('s.destination_id')
    .orderBy('s.metric')
    .orderBy('s.observed_at', 'desc');
}

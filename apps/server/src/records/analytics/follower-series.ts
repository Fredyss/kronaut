import type { TenantDb } from '@kronaut/db';
import type * as z from 'zod';
import type { DayRange, DayValue } from './day-range.ts';
import { storedValue } from './store.ts';

type DayValueDto = z.output<typeof DayValue>;

export interface Followers {
  readonly followers: DayValueDto[];
  readonly before: DayValueDto | null;
}

function followerRows(trx: TenantDb, workspaceId: string, accountIds: readonly string[]) {
  return trx
    .selectFrom('account_daily_metrics')
    .select(['social_account_id', 'day', 'value'])
    .where('workspace_id', '=', workspaceId)
    .where('social_account_id', 'in', accountIds)
    .where('metric', '=', 'followers');
}

function dayValue(row: { readonly day: string; readonly value: string | null }): DayValueDto {
  return { day: row.day, value: storedValue(row.value) };
}

export async function readFollowers(
  trx: TenantDb,
  workspaceId: string,
  accountIds: readonly string[],
  range: DayRange,
): Promise<ReadonlyMap<string, Followers>> {
  if (accountIds.length === 0) return new Map();
  const inRange = await followerRows(trx, workspaceId, accountIds)
    .where('day', '>=', range.from)
    .where('day', '<=', range.to)
    .orderBy('day')
    .execute();
  const before = await followerRows(trx, workspaceId, accountIds)
    .distinctOn('social_account_id')
    .where('day', '<', range.from)
    .orderBy('social_account_id')
    .orderBy('day', 'desc')
    .execute();
  const days = Map.groupBy(inRange, (row) => row.social_account_id);
  const last = new Map(before.map((row) => [row.social_account_id, dayValue(row)]));
  return new Map(
    accountIds.map((id) => [
      id,
      { followers: (days.get(id) ?? []).map(dayValue), before: last.get(id) ?? null },
    ]),
  );
}

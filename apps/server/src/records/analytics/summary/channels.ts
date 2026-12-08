import type { AccessScope } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { accountInScope } from '../../../access/post-access/reads.ts';
import type { DayRange } from '../day-range.ts';
import { storedValue } from '../store.ts';

export interface AccountFilter {
  readonly scope: AccessScope | null;
  readonly channelId: string | undefined;
  readonly brand: { readonly brandId: string | null } | undefined;
  readonly groupId: string | undefined;
}

export interface SummaryScope {
  readonly workspaceId: string;
  readonly scope: AccessScope | null;
  readonly accountIds: readonly string[];
  readonly range: DayRange;
}

export async function accountRows(trx: TenantDb, workspaceId: string, filter: AccountFilter) {
  const { scope, channelId, brand, groupId } = filter;
  let query = trx
    .selectFrom('social_accounts as a')
    .select(['a.id', 'a.provider'])
    .where('a.workspace_id', '=', workspaceId);
  if (scope !== null) query = query.where(accountInScope(scope));
  if (channelId !== undefined) query = query.where('a.id', '=', channelId);
  if (brand !== undefined) {
    query =
      brand.brandId === null
        ? query.where('a.brand_id', 'is', null)
        : query.where('a.brand_id', '=', brand.brandId);
  }
  if (groupId !== undefined) {
    query = query.where((eb) =>
      eb.exists(
        eb
          .selectFrom('account_group_members as m')
          .select('m.group_id')
          .whereRef('m.workspace_id', '=', 'a.workspace_id')
          .whereRef('m.social_account_id', '=', 'a.id')
          .where('m.group_id', '=', groupId),
      ),
    );
  }
  return await query.orderBy('a.created_at').orderBy('a.id').execute();
}

function followerRows(trx: TenantDb, { workspaceId, accountIds }: SummaryScope) {
  return trx
    .selectFrom('account_daily_metrics')
    .select(['social_account_id', 'day', 'value'])
    .where('workspace_id', '=', workspaceId)
    .where('social_account_id', 'in', accountIds)
    .where('metric', '=', 'followers');
}

interface DayValue {
  readonly day: string;
  readonly value: number | null;
}

export interface Followers {
  readonly followers: readonly DayValue[];
  readonly before: DayValue | null;
}

export async function followersOf(
  trx: TenantDb,
  scope: SummaryScope,
): Promise<ReadonlyMap<string, Followers>> {
  const inRange = await followerRows(trx, scope)
    .where('day', '>=', scope.range.from)
    .where('day', '<=', scope.range.to)
    .orderBy('day')
    .execute();
  const before = await followerRows(trx, scope)
    .distinctOn('social_account_id')
    .where('day', '<', scope.range.from)
    .orderBy('social_account_id')
    .orderBy('day', 'desc')
    .execute();
  const dayValue = (row: { day: string; value: string | null }) => ({
    day: row.day,
    value: storedValue(row.value),
  });
  const days = Map.groupBy(inRange, (row) => row.social_account_id);
  const last = new Map(before.map((row) => [row.social_account_id, dayValue(row)]));
  return new Map(
    scope.accountIds.map((id) => [
      id,
      { followers: (days.get(id) ?? []).map(dayValue), before: last.get(id) ?? null },
    ]),
  );
}

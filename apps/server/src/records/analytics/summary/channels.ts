import type { AccessScope } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { accountInScope } from '../../../access/post-access/reads.ts';
import type { DayRange } from '../day-range.ts';

export interface AccountFilter {
  readonly scope: AccessScope | null;
  readonly channelId: string | undefined;
  readonly brand: { readonly brandId: string | null } | undefined;
  readonly groupId: string | undefined;
  readonly publishType: string | undefined;
}

export interface SummaryScope {
  readonly workspaceId: string;
  readonly scope: AccessScope | null;
  readonly accountIds: readonly string[];
  readonly range: DayRange;
  readonly publishType: string | undefined;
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

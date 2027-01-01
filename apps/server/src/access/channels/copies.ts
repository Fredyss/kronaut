import type { TenantDb } from '@kronaut/db';
import type { ChannelRef } from './channel-ref.ts';

// What `account_kind` says once the profile is wiped: on Instagram the kind comes from the person's account.
export const UNKNOWN_KIND = 'unknown';

function destinationsOf(trx: TenantDb, { workspaceId, accountId }: ChannelRef) {
  return trx
    .selectFrom('post_destinations')
    .select('id')
    .where('workspace_id', '=', workspaceId)
    .where('social_account_id', '=', accountId);
}

export async function clearLabels(
  trx: TenantDb,
  { workspaceId, accountId }: ChannelRef,
): Promise<void> {
  await trx
    .updateTable('post_destinations')
    .set({ account_label: '' })
    .where('workspace_id', '=', workspaceId)
    .where('social_account_id', '=', accountId)
    .where('account_label', '<>', '')
    .execute();
}

export async function deleteNumbers(trx: TenantDb, channel: ChannelRef): Promise<void> {
  const { workspaceId, accountId } = channel;
  await trx
    .deleteFrom('account_daily_metrics')
    .where('workspace_id', '=', workspaceId)
    .where('social_account_id', '=', accountId)
    .execute();
  for (const table of ['post_metric_snapshots', 'destination_metric_pulls'] as const) {
    await trx
      .deleteFrom(table)
      .where('workspace_id', '=', workspaceId)
      .where('destination_id', 'in', destinationsOf(trx, channel))
      .execute();
  }
}

// One update for name and link: a second one in the same transaction would check the foreign keys again and wait for a
// post that is being erased, which waits for the destination. Only rows that hold a link are touched after that, so a part
// that is being sent at this moment is never waited for.
export async function clearLabelsAndLinks(trx: TenantDb, channel: ChannelRef): Promise<void> {
  const { workspaceId, accountId } = channel;
  await trx
    .updateTable('post_destinations')
    .set({ account_label: '', remote_url: null })
    .where('workspace_id', '=', workspaceId)
    .where('social_account_id', '=', accountId)
    .where((eb) => eb.or([eb('account_label', '<>', ''), eb('remote_url', 'is not', null)]))
    .execute();
  await trx
    .updateTable('destination_sends')
    .set({ remote_url: null })
    .where('workspace_id', '=', workspaceId)
    .where('social_account_id', '=', accountId)
    .where('remote_url', 'is not', null)
    .execute();
  for (const table of ['destination_items', 'publish_attempts'] as const) {
    await trx
      .updateTable(table)
      .set({ remote_url: null })
      .where('workspace_id', '=', workspaceId)
      .where('destination_id', 'in', destinationsOf(trx, channel))
      .where('remote_url', 'is not', null)
      .execute();
  }
}

import type { TenantDb } from '@kronaut/db';
import type { ChannelRef } from './channel-ref.ts';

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

// Only rows that hold a link are touched, so a part that is being sent at this moment is never waited for.
export async function clearLinks(trx: TenantDb, channel: ChannelRef): Promise<void> {
  const { workspaceId, accountId } = channel;
  for (const table of ['post_destinations', 'destination_sends'] as const) {
    await trx
      .updateTable(table)
      .set({ remote_url: null })
      .where('workspace_id', '=', workspaceId)
      .where('social_account_id', '=', accountId)
      .where('remote_url', 'is not', null)
      .execute();
  }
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

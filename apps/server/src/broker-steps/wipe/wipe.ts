import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import { clearLabels, clearLinks, deleteNumbers } from '../../access/channels/copies.ts';
import { outdateExports } from '../../infrastructure/exports/outdate.ts';

export interface ChannelRef {
  readonly workspaceId: string;
  readonly accountId: string;
}

export async function markDisconnected(
  trx: TenantDb,
  { workspaceId, accountId }: ChannelRef,
  reason: string,
): Promise<void> {
  await trx
    .updateTable('social_accounts')
    .set({ status: 'disconnected', status_reason: reason, status_changed_at: sql<Date>`now()` })
    .where('workspace_id', '=', workspaceId)
    .where('id', '=', accountId)
    .execute();
}

export async function wipeProfile(
  trx: TenantDb,
  { workspaceId, accountId }: ChannelRef,
): Promise<void> {
  await trx
    .updateTable('social_accounts')
    .set({ handle: null, display_name: '', profile_url: null, provider_subject_id: null })
    .where('workspace_id', '=', workspaceId)
    .where('id', '=', accountId)
    .execute();
  await outdateExports(trx, workspaceId);
}

// All of it in the caller's transaction: a channel that is connected again finds nothing left (ADR-0132).
export async function wipeEverything(trx: TenantDb, channel: ChannelRef): Promise<void> {
  await clearLabels(trx, channel);
  await clearLinks(trx, channel);
  await deleteNumbers(trx, channel);
  await wipeProfile(trx, channel);
}

export async function deleteCredentials(
  trx: TenantDb,
  { workspaceId, accountId }: ChannelRef,
): Promise<number> {
  const { numDeletedRows } = await trx
    .deleteFrom('account_credentials')
    .where('workspace_id', '=', workspaceId)
    .where('social_account_id', '=', accountId)
    .executeTakeFirstOrThrow();
  return Number(numDeletedRows);
}

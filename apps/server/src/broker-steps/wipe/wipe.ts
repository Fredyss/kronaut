import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';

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

// An export still holds what was wiped: a finished one ends now, one being made starts over.
async function outdateExports(trx: TenantDb, workspaceId: string): Promise<void> {
  await trx
    .updateTable('workspace_exports')
    .set({
      outdated: true,
      expires_at: sql<Date | null>`case when state = 'ready' then least(expires_at, now()) end`,
    })
    .where('workspace_id', '=', workspaceId)
    .where('state', 'in', ['queued', 'running', 'ready'])
    .execute();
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

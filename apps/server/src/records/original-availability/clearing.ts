import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import type { ClearedFile } from './listing.ts';

export async function lockCleared(
  trx: TenantDb,
  { workspaceId, mediaId, key }: ClearedFile,
): Promise<boolean> {
  const row = await trx
    .selectFrom('media_assets')
    .select('id')
    .where('workspace_id', '=', workspaceId)
    .where('id', '=', mediaId)
    .where('storage_key', '=', key)
    .where('state', '=', 'ready')
    .where('original_purged_at', 'is not', null)
    .forUpdate()
    .executeTakeFirst();
  return row !== undefined;
}

export async function undoClearing(
  trx: TenantDb,
  { workspaceId, mediaId }: ClearedFile,
): Promise<void> {
  await trx
    .updateTable('media_assets')
    .set({ original_purged_at: null, damaged_at: null, updated_at: sql<Date>`now()` })
    .where('workspace_id', '=', workspaceId)
    .where('id', '=', mediaId)
    .execute();
}

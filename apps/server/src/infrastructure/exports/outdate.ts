import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';

// An export still holds what was wiped or erased: a finished one ends now, one being made starts over.
export async function outdateExports(trx: TenantDb, workspaceId: string): Promise<void> {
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

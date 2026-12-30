import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';

// Taken before asking for an export, finishing one and ending them. Otherwise one that is just being asked for would be
// missed here, and read what is being removed.
export async function lockExports(trx: TenantDb, workspaceId: string): Promise<void> {
  await sql`select pg_advisory_xact_lock(hashtextextended(${`workspace_exports:${workspaceId}`}, 0))`.execute(
    trx,
  );
}

// An export still holds what was wiped or erased: a finished one ends now, one being made starts over.
export async function outdateExports(trx: TenantDb, workspaceId: string): Promise<void> {
  await lockExports(trx, workspaceId);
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

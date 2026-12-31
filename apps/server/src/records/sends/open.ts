import type { TenantDb } from '@kronaut/db';

// The first part of each destination that may be live although nobody knows, with the id of that send.
export async function openSends(
  trx: TenantDb,
  workspaceId: string,
  destinationIds: readonly string[],
): Promise<ReadonlyMap<string, string>> {
  if (destinationIds.length === 0) return new Map();
  const rows = await trx
    .selectFrom('destination_sends')
    .select(['destination_id', 'send_id'])
    .where('workspace_id', '=', workspaceId)
    .where('destination_id', 'in', destinationIds)
    .where('state', '=', 'open')
    .orderBy('position', 'desc')
    .execute();
  return new Map(rows.map((row) => [row.destination_id, row.send_id as string]));
}

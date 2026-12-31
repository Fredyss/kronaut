import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import type { DestinationJob } from '../../infrastructure/jobs/destination-jobs.ts';

// An item says the same as the send record of its part, so one that may be live is never left as `pending` or `failed`.
export async function markDoubted(
  trx: TenantDb,
  workspaceId: string,
  destinationIds: readonly string[],
  state: 'sending' | 'unconfirmed',
): Promise<void> {
  if (destinationIds.length === 0) return;
  await trx
    .updateTable('destination_items as i')
    .from('destination_sends as s')
    .set({ state, send_started_at: sql<Date>`coalesce(i.send_started_at, s.opened_at)` })
    .where('i.workspace_id', '=', workspaceId)
    .where('i.destination_id', 'in', destinationIds)
    .whereRef('s.workspace_id', '=', 'i.workspace_id')
    .whereRef('s.destination_id', '=', 'i.destination_id')
    .whereRef('s.position', '=', 'i.position')
    .where('s.state', '=', 'open')
    .where('i.state', 'in', ['pending', 'sending', 'failed'])
    .execute();
}

// A part whose send may have arrived stays in flight.
export async function failRefusedItem(
  trx: TenantDb,
  { workspaceId, id }: DestinationJob,
): Promise<void> {
  await trx
    .updateTable('destination_items')
    .set({ state: 'failed' })
    .where('workspace_id', '=', workspaceId)
    .where('destination_id', '=', id)
    .where('state', '=', 'sending')
    .execute();
  await markDoubted(trx, workspaceId, [id], 'sending');
}

export async function cancelItems(
  trx: TenantDb,
  workspaceId: string,
  destinationIds: readonly string[],
): Promise<void> {
  await markDoubted(trx, workspaceId, destinationIds, 'unconfirmed');
  const items = trx
    .updateTable('destination_items')
    .where('workspace_id', '=', workspaceId)
    .where('destination_id', 'in', destinationIds);
  await items.set({ state: 'failed' }).where('state', '=', 'sending').execute();
  await items.set({ state: 'skipped' }).where('state', '=', 'pending').execute();
}

import type { TenantDb } from '@kronaut/db';
import { HttpError } from '../../../base/http/errors.ts';
import { liveDestinations } from '../../../steps/publish/live.ts';

export type ProgressReset = (
  trx: TenantDb,
  workspaceId: string,
  destinationIds: readonly string[],
) => Promise<void>;

export async function refuseLive(
  trx: TenantDb,
  workspaceId: string,
  destinationIds: readonly string[],
): Promise<void> {
  if ((await liveDestinations(trx, workspaceId, destinationIds)).size > 0) {
    throw new HttpError('destination_live', 'Part of this destination is already live.');
  }
}

export async function discardPublishProgress(
  trx: TenantDb,
  workspaceId: string,
  destinationIds: readonly string[],
): Promise<void> {
  if (destinationIds.length === 0) return;
  await refuseLive(trx, workspaceId, destinationIds);
  await trx
    .deleteFrom('destination_items')
    .where('workspace_id', '=', workspaceId)
    .where('destination_id', 'in', destinationIds)
    .execute();
}

export async function restartPublishProgress(
  trx: TenantDb,
  workspaceId: string,
  destinationIds: readonly string[],
): Promise<void> {
  if (destinationIds.length === 0) return;
  await trx
    .updateTable('destination_items')
    .set({ state: 'pending' })
    .where('workspace_id', '=', workspaceId)
    .where('destination_id', 'in', destinationIds)
    .where('state', 'not in', ['confirmed', 'skipped'])
    .execute();
}

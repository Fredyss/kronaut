import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import { HttpError } from '../../../base/http/errors.ts';
import { markDoubted } from '../../../steps/publish/doubted-items.ts';
import { liveDestinations } from '../../../steps/publish/live.ts';

export type ProgressReset = (
  trx: TenantDb,
  workspaceId: string,
  destinationIds: readonly string[],
) => Promise<void>;

// It may have gone out after the backup was made (ADR-0020). Back in draft, nothing would warn about a duplicate.
export async function refuseHeld(
  trx: TenantDb,
  workspaceId: string,
  destinationIds: readonly string[],
): Promise<void> {
  if (destinationIds.length === 0) return;
  const held = await trx
    .selectFrom('post_destinations')
    .select('id')
    .where('workspace_id', '=', workspaceId)
    .where('id', 'in', destinationIds)
    .where(sql<boolean>`restore_in_doubt(restore_held, state, run_at)`)
    .limit(1)
    .executeTakeFirst();
  if (held !== undefined) {
    throw new HttpError(
      'destination_live',
      'This destination may have gone out before a restore: send it again or cancel it.',
    );
  }
}

export async function refuseLive(
  trx: TenantDb,
  workspaceId: string,
  destinationIds: readonly string[],
): Promise<void> {
  if ((await liveDestinations(trx, workspaceId, destinationIds)).size > 0) {
    throw new HttpError('destination_live', 'Part of this destination is already live.');
  }
  await refuseHeld(trx, workspaceId, destinationIds);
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
  await markDoubted(trx, workspaceId, destinationIds, 'sending');
}

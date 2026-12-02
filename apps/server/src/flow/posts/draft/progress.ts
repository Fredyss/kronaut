import type { TenantDb } from '@kronaut/db';
import { HttpError } from '../../../base/http/errors.ts';

export type ProgressReset = (
  trx: TenantDb,
  workspaceId: string,
  destinationIds: readonly string[],
) => Promise<void>;

export async function liveDestinations(
  trx: TenantDb,
  workspaceId: string,
  destinationIds: readonly string[],
): Promise<ReadonlySet<string>> {
  if (destinationIds.length === 0) return new Set();
  // Under a standing approval an item that may have gone out also holds the cap place (ADR-0085);
  // a canceled row that kept its binding did so for such an item, which the cancel may have failed since.
  const rows = await trx
    .selectFrom('destination_items as i')
    .innerJoin('post_destinations as d', (join) =>
      join.onRef('d.workspace_id', '=', 'i.workspace_id').onRef('d.id', '=', 'i.destination_id'),
    )
    .select('i.destination_id')
    .distinct()
    .where('i.workspace_id', '=', workspaceId)
    .where('i.destination_id', 'in', destinationIds)
    .where((eb) =>
      eb.or([
        eb('i.state', '=', 'confirmed'),
        eb.and([
          eb.or([eb('i.state', 'in', ['sending', 'unconfirmed']), eb('d.state', '=', 'canceled')]),
          eb('d.standing_approval_id', 'is not', null),
        ]),
      ]),
    )
    .execute();
  return new Set(rows.map((row) => row.destination_id));
}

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

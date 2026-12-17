import type { TenantDb } from '@kronaut/db';

export async function liveDestinations(
  trx: TenantDb,
  workspaceId: string,
  destinationIds: readonly string[],
): Promise<ReadonlySet<string>> {
  if (destinationIds.length === 0) return new Set();
  // Under a standing approval an item that may have gone out also holds the cap place (ADR-0085);
  // a canceled row that kept its binding did so for such an item.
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
          eb.or([eb('i.state', '=', 'unconfirmed'), eb('d.state', '=', 'canceled')]),
          eb('d.standing_approval_id', 'is not', null),
        ]),
      ]),
    )
    .execute();
  return new Set(rows.map((row) => row.destination_id));
}

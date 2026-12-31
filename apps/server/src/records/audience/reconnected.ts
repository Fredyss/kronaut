import type { TenantDb } from '@kronaut/db';

interface Channel {
  readonly workspaceId: string;
  readonly accountId: string;
}

// What was refused with the old sign-in is asked again soon, and a read still running with it stores nothing. A wait
// the network asked for stays.
export async function readAgain(trx: TenantDb, { workspaceId, accountId }: Channel): Promise<void> {
  const reads = trx
    .updateTable('audience_reads')
    .where('workspace_id', '=', workspaceId)
    .where('destination_id', 'in', (eb) =>
      eb
        .selectFrom('post_destinations')
        .select('id')
        .where('workspace_id', '=', workspaceId)
        .where('social_account_id', '=', accountId),
    );
  await reads.set({ lease_id: null, lease_until: null }).execute();
  await reads
    .set({ last_outcome: null, next_read_at: null, failures: 0 })
    .where('last_outcome', 'is distinct from', 'rate_limited')
    .execute();
}

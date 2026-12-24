import type { Principal } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { liveDestinations } from './live.ts';

interface Row {
  readonly id: string;
  readonly state: string;
  readonly state_reason: string | null;
}

const RESTORED = 'restore_quarantine';
const NONE: ReadonlySet<string> = new Set();

// A backup can't say what went out after it was made, so a row held by a restore is in doubt (ADR-0020).
function inDoubt(row: Row): boolean {
  return row.state === 'unconfirmed' || row.state_reason === RESTORED;
}

export async function maybeLive(
  trx: TenantDb,
  workspaceId: string,
  rows: readonly Row[],
): Promise<ReadonlySet<string>> {
  if (rows.length === 0) return NONE;
  const items = await trx
    .selectFrom('destination_items')
    .select('destination_id')
    .distinct()
    .where('workspace_id', '=', workspaceId)
    .where(
      'destination_id',
      'in',
      rows.map((row) => row.id),
    )
    .where('state', 'in', ['sending', 'unconfirmed'])
    .execute();
  const doubted = rows.filter(inDoubt).map((row) => row.id);
  return new Set([...doubted, ...items.map((item) => item.destination_id)]);
}

// A canceled destination can go back to draft and be sent anew, unless a live part keeps it canceled.
// One held by a restore waits for a person either way.
export async function onlyPersonCancels(
  trx: TenantDb,
  workspaceId: string,
  principal: Principal | null,
  rows: readonly Row[],
): Promise<ReadonlySet<string>> {
  if (principal?.kind === 'user') return NONE;
  const stopped = rows.filter((row) => row.state === 'blocked' || row.state === 'failed');
  const doubted = await maybeLive(trx, workspaceId, stopped);
  const live = await liveDestinations(trx, workspaceId, [...doubted]);
  const held = stopped.filter(
    (row) => doubted.has(row.id) && (row.state_reason === RESTORED || !live.has(row.id)),
  );
  return new Set(held.map((row) => row.id));
}

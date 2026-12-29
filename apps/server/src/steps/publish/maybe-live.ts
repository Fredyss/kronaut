import type { Principal } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import { liveDestinations } from './live.ts';

interface Row {
  readonly id: string;
  readonly state: string;
  readonly state_reason: string | null;
}

const RESTORED = 'restore_quarantine';
const NONE: ReadonlySet<string> = new Set();

// A backup can't say what went out after it was made, so what a restore holds is in doubt (ADR-0020).
async function heldByRestore(
  trx: TenantDb,
  workspaceId: string,
  rows: readonly Row[],
): Promise<ReadonlySet<string>> {
  const marked = await trx
    .selectFrom('post_destinations')
    .select('id')
    .where('workspace_id', '=', workspaceId)
    .where(
      'id',
      'in',
      rows.map((row) => row.id),
    )
    .where(sql<boolean>`restore_in_doubt(restore_held, state, run_at)`)
    .execute();
  const blocked = rows.filter((row) => row.state_reason === RESTORED);
  return new Set([...marked, ...blocked].map((row) => row.id));
}

async function doubtful(
  trx: TenantDb,
  workspaceId: string,
  rows: readonly Row[],
  held: ReadonlySet<string>,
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
  const doubted = rows.filter((row) => row.state === 'unconfirmed' || held.has(row.id));
  return new Set([...doubted.map((row) => row.id), ...items.map((item) => item.destination_id)]);
}

export async function maybeLive(
  trx: TenantDb,
  workspaceId: string,
  rows: readonly Row[],
): Promise<ReadonlySet<string>> {
  if (rows.length === 0) return NONE;
  return await doubtful(trx, workspaceId, rows, await heldByRestore(trx, workspaceId, rows));
}

// A canceled destination can go back to draft and be sent anew, unless a live part keeps it canceled.
// One held by a restore waits for a person either way.
export async function onlyPersonCancels(
  trx: TenantDb,
  workspaceId: string,
  principal: Principal | null,
  rows: readonly Row[],
): Promise<ReadonlySet<string>> {
  if (principal?.kind === 'user' || rows.length === 0) return NONE;
  const held = await heldByRestore(trx, workspaceId, rows);
  const stopped = rows.filter((row) => row.state === 'blocked' || row.state === 'failed');
  const doubted = await doubtful(trx, workspaceId, stopped, held);
  const live = await liveDestinations(trx, workspaceId, [...doubted]);
  return new Set([...held, ...[...doubted].filter((id) => !live.has(id))]);
}

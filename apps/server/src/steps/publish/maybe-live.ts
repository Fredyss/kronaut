import type { Principal } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import { HttpError } from '../../base/http/errors.ts';
import { openSends } from '../../records/sends/open.ts';
import { liveDestinations } from './live.ts';

interface Row {
  readonly id: string;
  readonly state: string;
  readonly state_reason: string | null;
}

const RESTORED = 'restore_quarantine';
const NONE: ReadonlySet<string> = new Set();

// A backup can't say what went out after it was made, so what a restore holds is in doubt (ADR-0020).
export async function heldByRestore(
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
  const open = await openSends(
    trx,
    workspaceId,
    rows.map((row) => row.id),
  );
  const doubted = rows.filter((row) => row.state === 'unconfirmed' || held.has(row.id));
  return new Set([...doubted.map((row) => row.id), ...open.keys()]);
}

export async function maybeLive(
  trx: TenantDb,
  workspaceId: string,
  rows: readonly Row[],
): Promise<ReadonlySet<string>> {
  if (rows.length === 0) return NONE;
  return await doubtful(trx, workspaceId, rows, await heldByRestore(trx, workspaceId, rows));
}

const SETTLED_BY_WORKER: ReadonlySet<string> = new Set(['publishing', 'verifying']);

// What an API key or agent leaves to a person: a destination that may be live, whatever it waits for. Taken back, its
// place under a daily cap would be free again and its record out of the way of the next schedule. One with a part that
// is confirmed live keeps both, and one that is being sent or checked only stops afterwards.
async function leftToPerson(
  trx: TenantDb,
  workspaceId: string,
  principal: Principal | null,
  rows: readonly Pick<Row, 'id' | 'state'>[],
): Promise<ReadonlySet<string>> {
  if (principal?.kind === 'user') return NONE;
  const waiting = rows.filter((row) => !SETTLED_BY_WORKER.has(row.state)).map((row) => row.id);
  const doubted = [...(await openSends(trx, workspaceId, waiting)).keys()];
  const live = await liveDestinations(trx, workspaceId, doubted);
  return new Set(doubted.filter((id) => !live.has(id)));
}

// One held by a restore waits for a person either way.
export async function onlyPersonCancels(
  trx: TenantDb,
  workspaceId: string,
  principal: Principal | null,
  rows: readonly Row[],
): Promise<ReadonlySet<string>> {
  if (principal?.kind === 'user' || rows.length === 0) return NONE;
  const held = await heldByRestore(trx, workspaceId, rows);
  return new Set([...held, ...(await leftToPerson(trx, workspaceId, principal, rows))]);
}

export async function refuseKeyInDoubt(
  trx: TenantDb,
  workspaceId: string,
  principal: Principal | null,
  rows: readonly Pick<Row, 'id' | 'state'>[],
): Promise<void> {
  if ((await leftToPerson(trx, workspaceId, principal, rows)).size === 0) return;
  throw new HttpError(
    'forbidden',
    'Only a person signed in can take back a destination that may already be live.',
  );
}

import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import { Temporal } from 'temporal-polyfill';

function rowOf(trx: TenantDb, workspaceId: string) {
  return trx
    .selectFrom('workspaces')
    .select(sql<boolean>`deletion_requested_at is null`.as('open'))
    .where('id', '=', workspaceId);
}

export async function isOpen(trx: TenantDb, workspaceId: string): Promise<boolean> {
  return (await rowOf(trx, workspaceId).executeTakeFirst())?.open === true;
}

// The first lock of a run's transaction, so the run ends before the workspace closes or finds it closed.
export async function lockOpen(trx: TenantDb, workspaceId: string): Promise<boolean> {
  return (await rowOf(trx, workspaceId).forShare().executeTakeFirst())?.open === true;
}

export interface WorkspaceRow {
  readonly name: string;
  readonly deletionRequestedAt: Date | null;
}

// The first lock of whatever closes, opens or empties a workspace, after the session and the memberships.
export async function lockToChange(
  trx: TenantDb,
  workspaceId: string,
): Promise<WorkspaceRow | undefined> {
  return await trx
    .selectFrom('workspaces')
    .select(['name', 'deletion_requested_at as deletionRequestedAt'])
    .where('id', '=', workspaceId)
    .forNoKeyUpdate()
    .executeTakeFirst();
}

export const GRACE_DAYS = 7;

// Of the workspaces row in the query, by the clock of the database.
export function graceOver() {
  return sql<boolean>`coalesce(clock_timestamp() >= deletion_requested_at
    + make_interval(hours => ${GRACE_DAYS * 24}), false)`;
}

// For whoever puts a file in place for a row that is there already, as its first lock. The final delete holds the
// workspace while it removes files, so it comes before or after, never in between.
export async function lockKept(trx: TenantDb, workspaceId: string): Promise<boolean> {
  const row = await trx
    .selectFrom('workspaces')
    .select(graceOver().as('over'))
    .where('id', '=', workspaceId)
    .forShare()
    .executeTakeFirst();
  return row?.over === false;
}

export function deleteAfter(deletionRequestedAt: Date): Temporal.Instant {
  return Temporal.Instant.fromEpochMilliseconds(deletionRequestedAt.getTime()).add({
    hours: GRACE_DAYS * 24,
  });
}

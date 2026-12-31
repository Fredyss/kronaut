import { toDate } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import type { Temporal } from 'temporal-polyfill';

export type CoverProblem =
  | 'mismatch'
  | 'revoked'
  | 'paused'
  | 'author'
  | 'key_inactive'
  | 'granter'
  | 'policy'
  | 'window'
  | 'cap';

export interface CoverTarget {
  readonly id: string;
  readonly accountId: string;
  readonly at: Temporal.Instant;
}

export interface CoverQuery {
  readonly workspaceId: string;
  readonly grantId: string;
  readonly targets: readonly CoverTarget[];
}

export interface CoverCheck {
  readonly workspaceId: string;
  readonly standingId: string;
  readonly grantId: string;
  readonly destinationId: string;
  readonly at: Temporal.Instant;
}

export async function coverProblem(trx: TenantDb, check: CoverCheck): Promise<CoverProblem | null> {
  const { rows } = await sql<{ problem: CoverProblem | null }>`
    select standing_cover_problem(${check.workspaceId}::uuid, ${check.standingId}::uuid,
      ${check.grantId}::uuid, ${check.destinationId}::uuid, ${toDate(check.at)}) as problem`.execute(
    trx,
  );
  const row = rows[0];
  return row === undefined ? 'mismatch' : row.problem;
}

// Before a check of several, because each check locks its own: in one order, so that two of them never wait for each other.
export async function lockStandings(
  trx: TenantDb,
  workspaceId: string,
  ids: readonly string[],
): Promise<void> {
  if (ids.length < 2) return;
  await trx
    .selectFrom('standing_approvals')
    .select('id')
    .where('workspace_id', '=', workspaceId)
    .where('id', 'in', ids)
    .orderBy('id')
    .forUpdate()
    .execute();
}

// Every target must be covered: a post that is only partly covered goes through the normal approval.
export async function standingCover(
  trx: TenantDb,
  query: CoverQuery,
): Promise<ReadonlyMap<string, string> | undefined> {
  const { workspaceId, grantId, targets } = query;
  if (targets.length === 0) return undefined;
  const live = await trx
    .selectFrom('standing_approvals')
    .select(['id', 'social_account_id'])
    .where('workspace_id', '=', workspaceId)
    .where('grant_id', '=', grantId)
    .where('revoked_at', 'is', null)
    .where('social_account_id', 'in', [...new Set(targets.map((t) => t.accountId))])
    .execute();
  await lockStandings(
    trx,
    workspaceId,
    live.map((row) => row.id),
  );
  const byAccount = new Map(live.map((row) => [row.social_account_id, row.id]));
  const covered = new Map<string, string>();
  for (const target of targets) {
    const standingId = byAccount.get(target.accountId);
    if (standingId === undefined) return undefined;
    const check = { workspaceId, standingId, grantId, destinationId: target.id, at: target.at };
    if ((await coverProblem(trx, check)) !== null) return undefined;
    covered.set(target.id, standingId);
  }
  return covered;
}

export interface StandingParties {
  readonly granterId: string;
  readonly sponsorId: string;
  readonly grantId: string;
}

export async function standingParties(
  trx: TenantDb,
  workspaceId: string,
  standingId: string,
): Promise<StandingParties> {
  const row = await trx
    .selectFrom('standing_approvals as s')
    .innerJoin('access_grants as g', (join) =>
      join.onRef('g.workspace_id', '=', 's.workspace_id').onRef('g.id', '=', 's.grant_id'),
    )
    .select(['s.granted_by_user_id', 'g.sponsor_user_id', 's.grant_id'])
    .where('s.workspace_id', '=', workspaceId)
    .where('s.id', '=', standingId)
    .executeTakeFirstOrThrow();
  return {
    granterId: row.granted_by_user_id,
    sponsorId: row.sponsor_user_id,
    grantId: row.grant_id,
  };
}

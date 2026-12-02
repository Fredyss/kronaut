import { type AccessScope, encodePublicId } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import * as z from 'zod';
import { accountInScope } from '../../access/post-access/reads.ts';

export const DAILY_CAP_DEFAULT = 3;
export const DAILY_CAP_MAX = 20;
export const WINDOW_MAX_DAYS = 90;

export const StandingApprovalSchema = z.object({
  id: z.string(),
  grantId: z.string(),
  channelId: z.string(),
  grantedBy: z.string(),
  windowStart: z.string(),
  windowEnd: z.string(),
  dailyCap: z.number().int(),
  createdAt: z.string(),
  revokedAt: z.string().nullable(),
  revokedBy: z.string().nullable(),
  used: z.number().int(),
});

export type StandingApprovalDto = z.output<typeof StandingApprovalSchema>;

export interface StandingFilter {
  readonly workspaceId: string;
  readonly id?: string;
  readonly grantId?: string;
  readonly channelId?: string;
  readonly liveOnly?: boolean;
  readonly scope?: AccessScope | null;
}

function listQuery(trx: TenantDb, filter: StandingFilter) {
  let query = trx
    .selectFrom('standing_approvals as s')
    .select([
      's.id',
      's.grant_id',
      's.social_account_id',
      's.granted_by_user_id',
      's.window_start',
      's.window_end',
      's.daily_cap',
      's.created_at',
      's.revoked_at',
      's.revoked_by_user_id',
    ])
    .select((eb) =>
      eb
        .selectFrom('post_destinations as d')
        .select(sql<string>`count(*)`.as('n'))
        .whereRef('d.workspace_id', '=', 's.workspace_id')
        .whereRef('d.standing_approval_id', '=', 's.id')
        .as('used'),
    )
    .where('s.workspace_id', '=', filter.workspaceId);
  if (filter.id !== undefined) query = query.where('s.id', '=', filter.id);
  if (filter.grantId !== undefined) query = query.where('s.grant_id', '=', filter.grantId);
  if (filter.channelId !== undefined) {
    query = query.where('s.social_account_id', '=', filter.channelId);
  }
  if (filter.liveOnly === true) query = query.where('s.revoked_at', 'is', null);
  const { scope } = filter;
  if (scope !== undefined && scope !== null) {
    query = query.where(({ exists, selectFrom }) =>
      exists(
        selectFrom('social_accounts as a')
          .select(sql`1`.as('one'))
          .whereRef('a.workspace_id', '=', 's.workspace_id')
          .whereRef('a.id', '=', 's.social_account_id')
          .where(accountInScope(scope)),
      ),
    );
  }
  return query.orderBy('s.created_at', 'desc').orderBy('s.id', 'desc');
}

type Row = Awaited<ReturnType<ReturnType<typeof listQuery>['execute']>>[number];

function iso(date: Date): string {
  return date.toISOString();
}

function standingDto(row: Row): StandingApprovalDto {
  return {
    id: encodePublicId('standingApproval', row.id),
    grantId: encodePublicId('grant', row.grant_id),
    channelId: encodePublicId('socialAccount', row.social_account_id),
    grantedBy: encodePublicId('user', row.granted_by_user_id),
    windowStart: iso(row.window_start),
    windowEnd: iso(row.window_end),
    dailyCap: row.daily_cap,
    createdAt: iso(row.created_at),
    revokedAt: row.revoked_at === null ? null : iso(row.revoked_at),
    revokedBy:
      row.revoked_by_user_id === null ? null : encodePublicId('user', row.revoked_by_user_id),
    used: Number(row.used ?? 0),
  };
}

export async function listStanding(
  trx: TenantDb,
  filter: StandingFilter,
): Promise<StandingApprovalDto[]> {
  return (await listQuery(trx, filter).limit(200).execute()).map(standingDto);
}

export async function readStanding(trx: TenantDb, workspaceId: string, id: string) {
  const [found] = await listStanding(trx, { workspaceId, id });
  return found;
}

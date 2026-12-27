import { type AccessScope, encodePublicId } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import * as z from 'zod';
import { accountInScope } from '../../access/post-access/reads.ts';

export const DAILY_CAP_DEFAULT = 3;
export const DAILY_CAP_MAX = 20;
export const WINDOW_MAX_DAYS = 90;
export const CHANNELS_MAX = 50;
export const HISTORY_MAX = 200;

export const StandingApprovalSchema = z.object({
  id: z.string(),
  grantId: z.string(),
  agent: z.object({
    name: z.string(),
    kind: z.enum(['api_key', 'oauth']),
    ended: z.boolean(),
    paused: z.boolean(),
  }),
  paused: z.boolean(),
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

const AGENT_ENDED = sql<boolean>`access_grant_ended(s.workspace_id, s.grant_id)`;

// One whose agent has ended stays until no waiting post uses it: its revoke is how those posts are stopped early.
const STILL_LISTED = sql<boolean>`(s.revoked_at is null and (not ${AGENT_ENDED} or exists (
  select 1 from post_destinations d
   where d.workspace_id = s.workspace_id and d.standing_approval_id = s.id
     and d.state in ('scheduled', 'retry_wait'))))`;

export interface StandingFilter {
  readonly workspaceId: string;
  readonly ids?: readonly string[];
  readonly grantId?: string;
  readonly channelId?: string;
  readonly liveOnly?: boolean;
  readonly scope?: AccessScope | null;
}

function listQuery(trx: TenantDb, filter: StandingFilter) {
  let query = trx
    .selectFrom('standing_approvals as s')
    .innerJoin('access_grants as g', (join) =>
      join.onRef('g.workspace_id', '=', 's.workspace_id').onRef('g.id', '=', 's.grant_id'),
    )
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
      'g.name as agent_name',
      'g.kind as agent_kind',
      's.paused_at',
      'g.paused_at as agent_paused_at',
      AGENT_ENDED.as('agent_ended'),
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
  if (filter.ids !== undefined) query = query.where('s.id', 'in', [...filter.ids]);
  if (filter.grantId !== undefined) query = query.where('s.grant_id', '=', filter.grantId);
  if (filter.channelId !== undefined) {
    query = query.where('s.social_account_id', '=', filter.channelId);
  }
  if (filter.liveOnly === true) query = query.where(STILL_LISTED);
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
    agent: {
      name: row.agent_name,
      kind: row.agent_kind === 'oauth' ? 'oauth' : 'api_key',
      ended: row.agent_ended,
      paused: row.agent_paused_at !== null,
    },
    paused: row.paused_at !== null,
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
  const query = listQuery(trx, filter);
  // Live ones are never cut short: one left out would keep covering posts with no way to revoke it (ADR-0101).
  const rows = await (filter.liveOnly === true ? query : query.limit(HISTORY_MAX)).execute();
  return rows.map(standingDto);
}

export async function readStandings(
  trx: TenantDb,
  workspaceId: string,
  ids: readonly string[],
): Promise<StandingApprovalDto[]> {
  const rows = await listQuery(trx, { workspaceId, ids }).execute();
  const byId = new Map(rows.map((row) => [row.id, standingDto(row)]));
  return ids.flatMap((id) => byId.get(id) ?? []);
}

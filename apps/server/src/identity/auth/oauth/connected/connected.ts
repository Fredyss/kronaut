import { encodePublicId } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import { type AccessIds, NO_ACCESS } from '../../grants/input.ts';
import { accessDto, accessOf, scopeRowsOf } from '../../grants/store.ts';
import { isLoopbackRedirect } from '../redirect.ts';

export const CONNECTED_MAX = 200;

interface ConnectedRow {
  readonly id: string;
  readonly name: string;
  readonly scopes: string[];
  readonly resource_scope: string;
  readonly sponsor_user_id: string;
  readonly created_at: Date;
  readonly last_used_at: Date | null;
  readonly sponsor_name: string | null;
  readonly oauth_redirect_origin: string | null;
  readonly oauth_client_host: string | null;
  readonly paused_at: Date | null;
}

export interface ConnectedAgent {
  readonly row: ConnectedRow;
  readonly access: AccessIds;
}

// A refresh family lives 30 days past its last use and 365 days past consent; with no live refresh token left
// the agent can't come back, so the connection counts as gone even before the daily sweep revokes it.
export const LIVE_FAMILY = sql<boolean>`oauth_family_live(g.workspace_id, g.id)`;

// A grant's newest token marks its last use: an agent at work refreshes its one-hour access token.
function liveGrants(trx: TenantDb, workspaceId: string): Promise<ConnectedRow[]> {
  return trx
    .selectFrom('access_grants as g')
    .leftJoin(
      sql<{ user_id: string; name: string | null }>`(
        select user_id, coalesce(nullif(display_name, ''), email) as name
          from workspace_member_profiles())`.as('p'),
      'p.user_id',
      'g.sponsor_user_id',
    )
    .select([
      'g.id',
      'g.name',
      'g.scopes',
      'g.resource_scope',
      'g.sponsor_user_id',
      'g.created_at',
      'g.oauth_redirect_origin',
      'g.oauth_client_host',
      'g.paused_at',
      'p.name as sponsor_name',
      (eb) =>
        eb
          .selectFrom('grant_tokens as t')
          .select(sql<Date>`max(t.created_at)`.as('used'))
          .whereRef('t.workspace_id', '=', 'g.workspace_id')
          .whereRef('t.grant_id', '=', 'g.id')
          .as('last_used_at'),
    ])
    .where('g.workspace_id', '=', workspaceId)
    .where('g.kind', '=', 'oauth')
    .where('g.revoked_at', 'is', null)
    .where(LIVE_FAMILY)
    .orderBy('g.id', 'desc')
    .limit(CONNECTED_MAX)
    .execute();
}

export async function listConnected(trx: TenantDb, workspaceId: string): Promise<ConnectedAgent[]> {
  const rows = await liveGrants(trx, workspaceId);
  const ids = rows.map((row) => row.id);
  if (ids.length === 0) return [];
  const scopesOf = await scopeRowsOf(trx, workspaceId, ids);
  return rows.map((row) => ({
    row,
    access: row.resource_scope === 'restricted' ? accessOf(scopesOf.get(row.id) ?? []) : NO_ACCESS,
  }));
}

export function connectedDto({ row, access }: ConnectedAgent) {
  const restricted = row.resource_scope === 'restricted';
  const origin = row.oauth_redirect_origin;
  return {
    id: encodePublicId('grant', row.id),
    clientName: row.name,
    paused: row.paused_at !== null,
    verifiedHost: row.oauth_client_host,
    redirectHost: origin === null ? null : new URL(origin).host,
    loopback: origin !== null && isLoopbackRedirect(`${origin}/`),
    sponsorId: encodePublicId('user', row.sponsor_user_id),
    sponsorName: row.sponsor_name,
    scopes: row.scopes,
    resourceScope: restricted ? ('restricted' as const) : ('workspace' as const),
    access: restricted ? accessDto(access) : null,
    connectedAt: row.created_at.toISOString(),
    lastUsedAt: row.last_used_at?.toISOString() ?? null,
  };
}

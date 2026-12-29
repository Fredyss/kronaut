import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import { HttpError } from '../../../base/http/errors.ts';
import { auditKey, type GrantActor, type RevocableKind } from './save.ts';

const ENDED = sql<boolean>`access_grant_ended(workspace_id, id)`;

function endedError(): HttpError {
  return new HttpError('conflict', 'It has ended and can no longer be confirmed.', {
    details: [{ path: 'authorization', code: 'ended' }],
  });
}

// Lifts the restore pause and nothing else; its standing approvals each wait for their own confirmation (ADR-0111).
export async function confirmGrant(
  actor: GrantActor,
  grantId: string,
  kind: RevocableKind,
): Promise<void> {
  const { workspaceId } = actor;
  await actor.ctx.tenant(async (trx) => {
    const grant = await trx
      .selectFrom('access_grants')
      .select(['paused_at', ENDED.as('ended')])
      .where('workspace_id', '=', workspaceId)
      .where('id', '=', grantId)
      .where('kind', '=', kind)
      .forUpdate()
      .executeTakeFirst();
    if (grant === undefined) throw new HttpError('not_found', 'Not found.');
    if (grant.ended) throw endedError();
    if (grant.paused_at === null) return;
    await trx
      .updateTable('access_grants')
      .set({ paused_at: null, updated_at: sql`now()` })
      .where('workspace_id', '=', workspaceId)
      .where('id', '=', grantId)
      .execute();
    await auditKey(trx, actor, { action: 'grant.confirmed', grantId, args: { kind } });
  });
}

export interface PausedCounts {
  readonly agents: number;
  readonly standingApprovals: number;
  readonly webhooks: number;
}

export async function countPaused(trx: TenantDb, workspaceId: string): Promise<PausedCounts> {
  const { rows } = await sql<PausedCounts>`
    select (select count(*)::int from access_grants g
             where g.workspace_id = ${workspaceId}::uuid and g.paused_at is not null
               and not access_grant_ended(g.workspace_id, g.id)) as agents,
           (select count(*)::int from standing_approvals s
             where s.workspace_id = ${workspaceId}::uuid and s.paused_at is not null
               and s.revoked_at is null and s.window_end > now()
               and not access_grant_ended(s.workspace_id, s.grant_id)) as "standingApprovals",
           (select count(*)::int from webhook_endpoints w
             where w.workspace_id = ${workspaceId}::uuid and w.paused_at is not null and w.enabled) as webhooks`.execute(
    trx,
  );
  return rows[0] ?? { agents: 0, standingApprovals: 0, webhooks: 0 };
}

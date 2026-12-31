import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import { stopReason } from './cancel.ts';
import { markDoubted } from './doubted-items.ts';
import { endDestinationCover } from './standing-cover.ts';
import {
  auditTransition,
  type DestinationRef,
  type StateChange,
  transition,
} from './transition.ts';

const BLOCKED = { state: 'blocked', reason: 'policy_denied' } as const;

function selectWaiting(trx: TenantDb, ref: DestinationRef) {
  return trx
    .selectFrom('post_destinations as d')
    .leftJoin('access_grants as g', (join) =>
      join
        .onRef('g.workspace_id', '=', 'd.workspace_id')
        .onRef('g.id', '=', 'd.scheduled_by_grant_id'),
    )
    .leftJoin('standing_approvals as s', (join) =>
      join
        .onRef('s.workspace_id', '=', 'd.workspace_id')
        .onRef('s.id', '=', 'd.standing_approval_id'),
    )
    .leftJoin('memberships as m', (join) =>
      join
        .onRef('m.workspace_id', '=', 'd.workspace_id')
        .on('m.user_id', '=', sql<string>`coalesce(d.scheduled_by_user_id, g.sponsor_user_id)`),
    )
    .select([
      'd.provider',
      'd.cancel_requested_at',
      'd.standing_approval_id',
      sql<boolean>`m.user_id is null`.as('scheduler_gone'),
      sql<boolean>`s.revoked_at is not null or g.revoked_at is not null`.as('cover_revoked'),
    ])
    .where('d.workspace_id', '=', ref.workspaceId)
    .where('d.id', '=', ref.id)
    .executeTakeFirstOrThrow();
}

export async function skipOpenItems(trx: TenantDb, ref: DestinationRef): Promise<void> {
  await markDoubted(trx, ref.workspaceId, [ref.id], 'unconfirmed');
  await trx
    .updateTable('destination_items')
    .set({ state: 'skipped' })
    .where('workspace_id', '=', ref.workspaceId)
    .where('destination_id', '=', ref.id)
    .where('state', 'in', ['pending', 'sending'])
    .execute();
}

// A cancel, revoke or removal that came while the part before was being sent found nothing waiting yet.
export async function stopWaitingPart(
  trx: TenantDb,
  ref: DestinationRef,
  attemptId: string,
): Promise<boolean> {
  const waiting = await selectWaiting(trx, ref);
  const stop = async (change: StateChange) => {
    await transition(trx, ref, change);
    await auditTransition(trx, ref, change, attemptId);
    return true;
  };
  if (waiting.cancel_requested_at !== null) {
    await stop({ state: 'canceled', reason: await stopReason(trx, ref.workspaceId) });
    await skipOpenItems(trx, ref);
    return true;
  }
  const { standing_approval_id: standingId, provider } = waiting;
  if (standingId !== null && (waiting.cover_revoked || waiting.scheduler_gone)) {
    const cause = { kind: 'claim', mainConfirmed: true, attemptId } as const;
    await endDestinationCover(trx, { ref, provider, standingId }, cause);
    return true;
  }
  return waiting.scheduler_gone ? await stop(BLOCKED) : false;
}

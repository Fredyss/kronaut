import { randomUUID } from 'node:crypto';
import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import { type AuditSource, auditActor, writeDestinationAudit } from '../../access/audit/write.ts';
import {
  destinationRef,
  type LockedDestination,
  type PostRef,
} from '../../access/post-access/locks.ts';
import { isOpen } from '../../base/workspaces/open.ts';
import { recordPostSettlement } from '../../identity/webhooks/events.ts';
import { dequeuePublish } from '../../infrastructure/jobs/jobs.ts';
import { transition } from './transition.ts';

export interface CancelTarget {
  readonly row: LockedDestination;
  readonly reason: 'user_canceled' | 'skipped_manual' | 'workspace_deleted';
  readonly args?: Readonly<Record<string, unknown>>;
}

export async function cancelLocked(
  trx: TenantDb,
  by: AuditSource,
  post: PostRef,
  targets: readonly CancelTarget[],
): Promise<void> {
  const { workspaceId, postId } = post;
  const actor = await auditActor(trx, workspaceId, by);
  const correlationId = randomUUID();
  for (const { row, reason, args } of targets) {
    const ref = destinationRef(workspaceId, postId, row, row.frozen_post_version);
    await transition(trx, ref, { state: 'canceled', reason });
    await dequeuePublish(trx, row.id);
    await writeDestinationAudit(trx, {
      ctx: by,
      actor,
      post,
      row,
      action: 'destination.canceled',
      postVersion: row.frozen_post_version,
      errorCode: reason,
      correlationId,
      ...(args === undefined ? {} : { args }),
    });
  }
  const ids = targets.map(({ row }) => row.id);
  const items = trx
    .updateTable('destination_items')
    .where('workspace_id', '=', workspaceId)
    .where('destination_id', 'in', ids);
  await items.set({ state: 'failed' }).where('state', '=', 'sending').execute();
  await items.set({ state: 'skipped' }).where('state', '=', 'pending').execute();
  await recordPostSettlement(trx, workspaceId, postId);
}

// A destination that is being sent stops after its current step.
export async function requestStop(
  trx: TenantDb,
  workspaceId: string,
  destinationIds: readonly string[],
): Promise<void> {
  if (destinationIds.length === 0) return;
  await trx
    .updateTable('post_destinations')
    .set({ cancel_requested_at: sql<Date>`now()` })
    .where('workspace_id', '=', workspaceId)
    .where('id', 'in', destinationIds)
    .execute();
}

export async function stopReason(
  trx: TenantDb,
  workspaceId: string,
): Promise<'user_canceled' | 'workspace_deleted'> {
  return (await isOpen(trx, workspaceId)) ? 'user_canceled' : 'workspace_deleted';
}

import { randomUUID } from 'node:crypto';
import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import { auditActor, writeDestinationAudit } from '../../../access/audit/write.ts';
import {
  destinationRef,
  type LockedDestination,
  type PostRef,
} from '../../../access/post-access/locks.ts';
import type { RequestContext } from '../../../base/http/request.ts';
import { recordPostSettlement } from '../../../identity/webhooks/events.ts';
import { dequeuePublish } from '../../../infrastructure/jobs/destination-jobs.ts';
import { transition } from '../../../steps/publish/transition.ts';

export const IN_FLIGHT: ReadonlySet<string> = new Set(['publishing', 'verifying']);

export interface CancelTarget {
  readonly row: LockedDestination;
  readonly reason: 'user_canceled' | 'skipped_manual';
  readonly args?: Readonly<Record<string, unknown>>;
}

export async function cancelLocked(
  trx: TenantDb,
  ctx: RequestContext,
  post: PostRef,
  targets: readonly CancelTarget[],
): Promise<void> {
  const { workspaceId, postId } = post;
  const actor = await auditActor(trx, workspaceId, ctx);
  const correlationId = randomUUID();
  for (const { row, reason, args } of targets) {
    const ref = destinationRef(workspaceId, postId, row, row.frozen_post_version);
    await transition(trx, ref, { state: 'canceled', reason });
    await dequeuePublish(trx, row.id);
    await writeDestinationAudit(trx, {
      ctx,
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

export async function requestStop(
  trx: TenantDb,
  ctx: RequestContext,
  post: PostRef,
  stopping: readonly LockedDestination[],
): Promise<void> {
  if (stopping.length === 0) return;
  await trx
    .updateTable('post_destinations')
    .set({ cancel_requested_at: sql<Date>`now()` })
    .where('workspace_id', '=', post.workspaceId)
    .where(
      'id',
      'in',
      stopping.map((row) => row.id),
    )
    .execute();
  const actor = await auditActor(trx, post.workspaceId, ctx);
  const correlationId = randomUUID();
  for (const row of stopping) {
    await writeDestinationAudit(trx, {
      ctx,
      actor,
      post,
      row,
      action: 'destination.cancel_requested',
      postVersion: row.frozen_post_version,
      errorCode: null,
      correlationId,
    });
  }
}

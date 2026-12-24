import { randomUUID } from 'node:crypto';
import type { DestinationState, StateReason } from '@kronaut/core';
import type { DB, TenantDb } from '@kronaut/db';
import type { UpdateObject } from 'kysely';
import {
  destinationEvent,
  isDestinationEventState,
  recordPostSettlement,
  writeWebhookEvent,
} from '../../identity/webhooks/events.ts';
import { notifyFor, notifyRestStopped } from '../../records/notifications/write.ts';

export type DestinationUpdate = UpdateObject<DB, 'post_destinations'>;

const AUDITED: ReadonlySet<DestinationState> = new Set([
  'published',
  'failed',
  'blocked',
  'unconfirmed',
  'awaiting_manual',
  'canceled',
]);

export interface DestinationRef {
  readonly workspaceId: string;
  readonly id: string;
  readonly postId: string;
  readonly postVersion: number | null;
  readonly socialAccountId: string;
  readonly version: number;
}

export interface StateChange {
  readonly state: DestinationState;
  readonly reason: StateReason | null;
}

// `told` holds the people who get another notice about the same stop.
interface ToldChange extends StateChange {
  readonly told?: readonly string[];
}

export interface TransitionTo extends StateChange {
  readonly set?: DestinationUpdate;
}

export async function transition(
  trx: TenantDb,
  ref: DestinationRef,
  { state, reason, set = {} }: TransitionTo,
): Promise<void> {
  const result = await trx
    .updateTable('post_destinations')
    .set({ ...set, state, state_reason: reason, version: ref.version + 1 })
    .where('workspace_id', '=', ref.workspaceId)
    .where('id', '=', ref.id)
    .where('version', '=', ref.version)
    .executeTakeFirst();
  if (result.numUpdatedRows !== 1n) throw new Error('destination changed under its lock');
}

async function failedItemPosition(
  trx: TenantDb,
  ref: DestinationRef,
  reason: StateReason | null,
): Promise<{ failed_item_position?: number }> {
  if (reason !== 'thread_incomplete') return {};
  const row = await trx
    .selectFrom('destination_items')
    .select('position')
    .where('workspace_id', '=', ref.workspaceId)
    .where('destination_id', '=', ref.id)
    .where('state', '=', 'failed')
    .orderBy('position')
    .executeTakeFirst();
  return row === undefined ? {} : { failed_item_position: row.position };
}

async function tellRestStopped(
  trx: TenantDb,
  ref: DestinationRef,
  reason: StateReason | null,
  told: readonly string[] = [],
): Promise<void> {
  const row = await trx
    .selectFrom('post_destinations')
    .select(['provider', 'published_at', 'version'])
    .where('workspace_id', '=', ref.workspaceId)
    .where('id', '=', ref.id)
    .executeTakeFirstOrThrow();
  if (row.published_at === null) return;
  await notifyRestStopped(trx, {
    workspaceId: ref.workspaceId,
    postId: ref.postId,
    destinationId: ref.id,
    provider: row.provider,
    socialAccountId: ref.socialAccountId,
    version: row.version,
    reason,
    told,
  });
}

export async function announceTransition(
  trx: TenantDb,
  ref: DestinationRef,
  { state, reason, told }: ToldChange,
  attemptId: string | null,
): Promise<void> {
  if (!isDestinationEventState(state)) return;
  const row = await trx
    .selectFrom('post_destinations')
    .select(['provider', 'remote_id', 'remote_url', 'version'])
    .where('workspace_id', '=', ref.workspaceId)
    .where('id', '=', ref.id)
    .executeTakeFirstOrThrow();
  const event = destinationEvent(ref.workspaceId, row.version, {
    destination_id: ref.id,
    post_id: ref.postId,
    post_version: ref.postVersion,
    social_account_id: ref.socialAccountId,
    provider: row.provider,
    state,
    reason,
    remote_id: row.remote_id,
    remote_url: row.remote_url,
    attempt_id: attemptId,
    ...(await failedItemPosition(trx, ref, reason)),
  });
  await writeWebhookEvent(trx, event);
  await notifyFor(trx, event);
  if (state === 'blocked') await tellRestStopped(trx, ref, reason, told);
}

export async function auditTransition(
  trx: TenantDb,
  ref: DestinationRef,
  change: ToldChange,
  attemptId: string | null,
): Promise<void> {
  const { state, reason } = change;
  if (!AUDITED.has(state)) return;
  await trx
    .insertInto('audit_events')
    .values({
      workspace_id: ref.workspaceId,
      actor_kind: 'system',
      surface: 'worker',
      action: `destination.${state}`,
      resource_kind: 'destination',
      resource_id: ref.id,
      post_id: ref.postId,
      post_version: ref.postVersion,
      social_account_ids: [ref.socialAccountId],
      outcome: 'ok',
      error_code: reason,
      correlation_id: attemptId ?? randomUUID(),
    })
    .execute();
  await announceTransition(trx, ref, change, attemptId);
  await recordPostSettlement(trx, ref.workspaceId, ref.postId);
}

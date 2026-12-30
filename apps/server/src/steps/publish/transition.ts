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
import { failRefusedItem } from './doubted-items.ts';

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

export type LostCover = { readonly requestId: string | null } | { readonly standingId: string };

// `told` holds the people who get another notice about the same stop.
interface ToldChange extends StateChange {
  readonly told?: readonly string[];
}

export interface AuditedChange extends ToldChange {
  readonly lost?: LostCover;
}

export interface TransitionTo extends StateChange {
  readonly set?: DestinationUpdate;
}

const ENDS_RESEND: ReadonlySet<string> = new Set(['canceled', 'draft', 'unconfirmed']);

export async function transition(
  trx: TenantDb,
  ref: DestinationRef,
  { state, reason, set = {} }: TransitionTo,
): Promise<void> {
  const ended = ENDS_RESEND.has(state) ? { resend_send_id: null } : {};
  const result = await trx
    .updateTable('post_destinations')
    .set({ ...set, ...ended, state, state_reason: reason, version: ref.version + 1 })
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
    .where('state', 'not in', ['confirmed', 'skipped'])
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

function auditedAs({ state, reason }: StateChange): string | null {
  if (AUDITED.has(state)) return `destination.${state}`;
  return state === 'draft' && reason === 'approval_voided' ? 'destination.approval_voided' : null;
}

function lostColumns(lost: LostCover | undefined) {
  if (lost === undefined) return {};
  if ('standingId' in lost) {
    const args = { approval_source: 'standing', standing_approval_id: lost.standingId };
    return { args_summary: JSON.stringify(args) };
  }
  const approval_source = lost.requestId === null ? 'exempt' : 'request';
  return {
    approval_request_id: lost.requestId,
    args_summary: JSON.stringify({ approval_source }),
  };
}

export async function auditTransition(
  trx: TenantDb,
  ref: DestinationRef,
  change: AuditedChange,
  attemptId: string | null,
): Promise<void> {
  const { reason } = change;
  const action = auditedAs(change);
  if (action === null) return;
  await trx
    .insertInto('audit_events')
    .values({
      workspace_id: ref.workspaceId,
      actor_kind: 'system',
      surface: 'worker',
      action,
      resource_kind: 'destination',
      resource_id: ref.id,
      post_id: ref.postId,
      post_version: ref.postVersion,
      social_account_ids: [ref.socialAccountId],
      outcome: 'ok',
      error_code: reason,
      ...lostColumns(change.lost),
      correlation_id: attemptId ?? randomUUID(),
    })
    .execute();
  await announceTransition(trx, ref, change, attemptId);
  await recordPostSettlement(trx, ref.workspaceId, ref.postId);
}

export async function holdAfterRestore(
  trx: TenantDb,
  ref: DestinationRef,
  attemptId: string | null = null,
): Promise<void> {
  const held = { state: 'blocked', reason: 'restore_quarantine' } as const;
  await transition(trx, ref, { ...held, set: { lease_until: null, resend_send_id: null } });
  await failRefusedItem(trx, ref);
  await auditTransition(trx, ref, held, attemptId);
}

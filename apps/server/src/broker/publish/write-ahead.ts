import { randomUUID } from 'node:crypto';
import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import { inWorkspace, type NetworkDeps } from '../../broker-steps/network/deps.ts';
import { sameChannel, sameContent, standingOf } from '../../records/sends/standing.ts';
import type { Begun, PartRef } from './begin.ts';
import {
  channelState,
  type FenceRefusal,
  fenceRefusal,
  type LockedDestination,
  type LockedPart,
  lockDestination,
  lockParts,
} from './lock.ts';

export type WriteAheadRefusal = FenceRefusal | 'channel' | 'app';

export type WriteAhead =
  | { readonly kind: 'open'; readonly sendId: string }
  | { readonly kind: 'refused'; readonly reason: WriteAheadRefusal };

export function partRow(trx: TenantDb, part: Omit<PartRef, 'runId'>) {
  return trx
    .updateTable('destination_sends')
    .where('workspace_id', '=', part.workspaceId)
    .where('destination_id', '=', part.destinationId)
    .where('position', '=', part.position);
}

// What a run may still send without a person: a part that isn't live, or one whose refusal didn't prove that.
export const NOT_SENT_YET = sql<boolean>`(state = 'ready' or (state = 'open' and not resent and refusal ->> 'unproven' = 'true'))`;

function resendRow(trx: TenantDb, part: PartRef) {
  return trx
    .selectFrom('destination_resends')
    .select([
      'send_id',
      'settings',
      'media',
      'content_hash',
      'frozen_at',
      'rendered_text',
      'rendered_sha256',
      'provider_state',
    ])
    .where('workspace_id', '=', part.workspaceId)
    .where('destination_id', '=', part.destinationId)
    .where('position', '=', part.position)
    .where('run_id', '=', part.runId);
}

async function dropResend(trx: TenantDb, part: PartRef): Promise<void> {
  await trx
    .deleteFrom('destination_resends')
    .where('workspace_id', '=', part.workspaceId)
    .where('destination_id', '=', part.destinationId)
    .where('position', '=', part.position)
    .execute();
}

// What the re-send says takes the place of what the send before it said.
export async function swapInResend(trx: TenantDb, begun: Begun): Promise<boolean> {
  const { part, resends } = begun;
  const ready = await resendRow(trx, part).forUpdate().executeTakeFirst();
  if (ready === undefined || ready.send_id !== resends) return false;
  const swapped = await partRow(trx, part)
    .set({
      settings: sql`${JSON.stringify(ready.settings)}::jsonb`,
      media: sql`${JSON.stringify(ready.media)}::jsonb`,
      content_hash: ready.content_hash,
      frozen_at: ready.frozen_at,
      rendered_text: ready.rendered_text,
      rendered_sha256: ready.rendered_sha256,
      provider_state: sql`${JSON.stringify(ready.provider_state)}::jsonb`,
      run_id: part.runId,
      resent: true,
    })
    .where('state', '=', 'open')
    .where('send_id', '=', resends)
    .executeTakeFirst();
  if (swapped.numUpdatedRows !== 1n) return false;
  await dropResend(trx, part);
  return true;
}

function mayOpen(
  begun: Begun,
  sendId: string | null,
  row: LockedPart | undefined,
  dest: LockedDestination,
): boolean {
  if (row === undefined || !sameChannel(row, dest)) return false;
  if (begun.accountId !== dest.social_account_id) return false;
  // This run's own send: a post type can have more than one public step.
  if (sendId !== null) {
    return row.state === 'open' && row.send_id === sendId && row.run_id === begun.part.runId;
  }
  if (begun.resends !== null) {
    return (
      row.state === 'open' && row.send_id === begun.resends && dest.resend_send_id === begun.resends
    );
  }
  const standing = standingOf(row, dest);
  const sendable = standing === 'free' || standing === 'retry';
  return sendable && row.run_id === begun.part.runId && sameContent(row, dest);
}

async function open(trx: TenantDb, begun: Begun, earlier: string | null): Promise<string> {
  const { part, attemptId } = begun;
  const sendId = earlier ?? randomUUID();
  await partRow(trx, part)
    .set({
      state: 'open',
      basis: null,
      refusal: null,
      send_id: sendId,
      attempt_id: attemptId,
      ...(earlier === null ? { opened_at: sql<Date>`now()`, settled_at: null } : {}),
    })
    .execute();
  await trx
    .updateTable('publish_attempts')
    .set({ public_send_at: sql<Date>`coalesce(public_send_at, now())` })
    .where('workspace_id', '=', part.workspaceId)
    .where('id', '=', attemptId)
    .where('finished_at', 'is', null)
    .execute();
  await trx
    .updateTable('destination_items')
    .set({ state: 'sending', send_started_at: sql<Date>`now()` })
    .where('workspace_id', '=', part.workspaceId)
    .where('destination_id', '=', part.destinationId)
    .where('position', '=', part.position)
    .where('state', 'in', ['pending', 'sending'])
    .execute();
  return sendId;
}

// Takes the place of the write-ahead of ADR-0008. Only after its commit may a public step start.
export function writeAhead(
  deps: Pick<NetworkDeps, 'db'>,
  begun: Begun,
  earlier: string | null,
): Promise<WriteAhead> {
  const { part, attemptId } = begun;
  return inWorkspace(deps, part.workspaceId, async (trx) => {
    const refused = (reason: WriteAheadRefusal) => ({ kind: 'refused', reason }) as const;
    const dest = await lockDestination(trx, part);
    const fence = await fenceRefusal(trx, { workspaceId: part.workspaceId, attemptId }, dest);
    if (dest === undefined || fence !== null) return refused(fence ?? 'fenced');
    const parts = await lockParts(trx, part);
    const row = parts.find((one) => one.position === part.position);
    if (!mayOpen(begun, earlier, row, dest)) return refused('fenced');
    const channel = await channelState(trx, part.workspaceId, begun.accountId);
    if (channel !== 'active') return refused(channel);
    if (earlier === null && begun.resends !== null && !(await swapInResend(trx, begun))) {
      return refused('fenced');
    }
    return { kind: 'open', sendId: await open(trx, begun, earlier) };
  });
}

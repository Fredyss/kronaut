import { randomUUID } from 'node:crypto';
import type { Actor, TenantDb } from '@kronaut/db';
import {
  type AuditActor,
  type AuditSource,
  auditActor,
  workerActor,
} from '../../access/audit/write.ts';
import { type OriginalRow, originalOf } from '../../records/original-availability/original.ts';

export interface AssetTarget {
  readonly workspaceId: string;
  readonly mediaId: string;
}

export interface MediaRecorder {
  readonly actor: AuditActor;
  readonly requestId: string | null;
}

export async function recorderOf(
  trx: TenantDb,
  workspaceId: string,
  source: AuditSource,
): Promise<MediaRecorder> {
  return { actor: await auditActor(trx, workspaceId, source), requestId: source.requestId };
}

export async function workerRecorder(
  trx: TenantDb,
  workspaceId: string,
  actor: Actor,
): Promise<MediaRecorder> {
  return { actor: await workerActor(trx, workspaceId, actor), requestId: null };
}

export async function recordMedia(
  trx: TenantDb,
  recorder: MediaRecorder,
  { workspaceId, mediaId }: AssetTarget,
  action: string,
): Promise<void> {
  await trx
    .insertInto('audit_events')
    .values({
      workspace_id: workspaceId,
      ...recorder.actor,
      action,
      resource_kind: 'media_asset',
      resource_id: mediaId,
      outcome: 'ok',
      correlation_id: randomUUID(),
      request_id: recorder.requestId,
    })
    .execute();
}

export async function auditMedia(
  trx: TenantDb,
  source: AuditSource,
  target: AssetTarget,
  action: string,
): Promise<void> {
  await recordMedia(trx, await recorderOf(trx, target.workspaceId, source), target, action);
}

interface Availability extends OriginalRow {
  readonly deleted_at: Date | null;
}

interface AssetFlags {
  readonly ai_generated: boolean;
  readonly ai_locked: boolean;
}

// Someone else can mark a video while it converts, so its last mark, not its uploader, names who set it.
export async function lastMarkedBy(
  trx: TenantDb,
  { workspaceId, mediaId }: AssetTarget,
  since: Date,
): Promise<Actor | undefined> {
  const row = await trx
    .selectFrom('audit_events')
    .select(['actor_kind', 'actor_id'])
    .where('workspace_id', '=', workspaceId)
    .where('resource_id', '=', mediaId)
    .where('action', '=', 'media.ai_marked')
    .where('occurred_at', '>=', since)
    .orderBy('occurred_at', 'desc')
    .limit(1)
    .executeTakeFirst();
  if (row === undefined || row.actor_id === null) return undefined;
  if (row.actor_kind !== 'user' && row.actor_kind !== 'grant') return undefined;
  return { kind: row.actor_kind, id: row.actor_id };
}

export interface ReuploadRecorders {
  readonly restore: MediaRecorder;
  readonly mark: MediaRecorder;
}

export async function recordReupload(
  trx: TenantDb,
  recorders: ReuploadRecorders,
  target: AssetTarget,
  { before, after }: { before: AssetFlags & Availability; after: AssetFlags },
): Promise<void> {
  if (before.deleted_at !== null || originalOf(before) === 'cleared') {
    await recordMedia(trx, recorders.restore, target, 'media.restored');
  }
  if (after.ai_generated !== before.ai_generated || after.ai_locked !== before.ai_locked) {
    await recordMedia(trx, recorders.mark, target, 'media.ai_marked');
  }
}

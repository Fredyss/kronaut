import { randomUUID } from 'node:crypto';
import type { Actor, TenantDb } from '@kronaut/db';
import {
  type AuditActor,
  type AuditSource,
  auditActor,
  workerActor,
} from '../../access/audit/write.ts';

export interface AssetTarget {
  readonly workspaceId: string;
  readonly mediaId: string;
}

export interface MediaRecorder {
  readonly actor: AuditActor | Awaited<ReturnType<typeof workerActor>>;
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

interface AssetFlags {
  readonly ai_generated: boolean;
  readonly ai_locked: boolean;
}

export async function recordReupload(
  trx: TenantDb,
  recorder: MediaRecorder,
  target: AssetTarget,
  { before, after }: { before: AssetFlags & { deleted_at: Date | null }; after: AssetFlags },
): Promise<void> {
  if (before.deleted_at !== null) await recordMedia(trx, recorder, target, 'media.restored');
  if (after.ai_generated !== before.ai_generated || after.ai_locked !== before.ai_locked) {
    await recordMedia(trx, recorder, target, 'media.ai_marked');
  }
}

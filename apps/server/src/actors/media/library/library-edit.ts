import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import { HttpError } from '../../../base/http/errors.ts';
import type { RequestContext } from '../../../base/http/request.ts';
import { lockStorageKeys } from '../../../records/original-availability/key-lock.ts';
import { usedByPost } from '../../../records/original-availability/use.ts';
import { WAIT_AGAIN } from '../../../records/original-availability/wait.ts';
import { ALT_TEXT_MAX } from '../dto.ts';
import { MediaError } from '../errors.ts';
import { type AssetTarget, auditMedia } from '../media-audit.ts';

function assetOf(trx: TenantDb, { workspaceId, mediaId }: AssetTarget) {
  return trx
    .selectFrom('media_assets')
    .select(['storage_key', 'ai_generated', 'ai_locked'])
    .where('workspace_id', '=', workspaceId)
    .where('id', '=', mediaId)
    .where('deleted_at', 'is', null)
    .where('in_library', '=', true)
    .where('state', 'in', ['ready', 'processing'])
    .where('duplicate_of_id', 'is', null);
}

function found<T>(row: T | undefined): T {
  if (row === undefined) throw new MediaError('not_found', 'media asset not found');
  return row;
}

// In the weaker lock: a post that uses the medium doesn't hold an edit up, and nobody who needs the row for a post
// queues behind one (Lock order, chapter 05).
export async function lockToEdit(trx: TenantDb, target: AssetTarget) {
  return found(await assetOf(trx, target).forNoKeyUpdate().executeTakeFirst());
}

// Only a delete waits for everyone who uses the medium. The key comes first, so that two deletes never queue for the row:
// a post or an upload that needs it would then queue behind the second one, which may wait for them.
async function lockToDelete(trx: TenantDb, target: AssetTarget): Promise<void> {
  const { storage_key } = found(await assetOf(trx, target).executeTakeFirst());
  await lockStorageKeys(trx, [storage_key]);
  found(await assetOf(trx, target).forUpdate().executeTakeFirst());
}

export function normalizeAltText(value: string | null): string | null {
  const text = value?.normalize('NFC').trim() ?? '';
  if (text === '') return null;
  if ([...text].length > ALT_TEXT_MAX) {
    throw new HttpError('unprocessable', 'The alt text is too long.', {
      details: [{ path: 'body.altText', code: 'too_long' }],
    });
  }
  return text;
}

function setColumns(trx: TenantDb, target: AssetTarget) {
  return trx
    .updateTable('media_assets')
    .where('workspace_id', '=', target.workspaceId)
    .where('id', '=', target.mediaId);
}

export async function updateAltText(
  trx: TenantDb,
  ctx: RequestContext,
  target: AssetTarget,
  altText: string | null | undefined,
): Promise<void> {
  await lockToEdit(trx, target);
  if (altText === undefined) return;
  await setColumns(trx, target).set({ alt_text: altText, updated_at: sql<Date>`now()` }).execute();
  await auditMedia(trx, ctx, target, 'media.updated');
}

function clearRefusal(row: { ai_generated: boolean; ai_locked: boolean }) {
  if (!row.ai_generated) return 'the media asset is not marked as AI-generated';
  if (row.ai_locked) return 'an API key or agent uploaded or marked this media asset';
  return null;
}

export async function clearAiGenerated(
  trx: TenantDb,
  ctx: RequestContext,
  target: AssetTarget,
): Promise<void> {
  const refusal = clearRefusal(await lockToEdit(trx, target));
  if (refusal !== null) throw new MediaError('conflict', refusal);
  await setColumns(trx, target)
    .set({ ai_generated: false, updated_at: sql<Date>`now()` })
    .execute();
  await auditMedia(trx, ctx, target, 'media.ai_cleared');
}

export async function softDelete(
  trx: TenantDb,
  ctx: RequestContext,
  target: AssetTarget,
): Promise<void> {
  await lockToDelete(trx, target);
  const { used } = await trx
    .selectNoFrom(usedByPost(target.workspaceId, target.mediaId).as('used'))
    .executeTakeFirstOrThrow();
  if (used) throw new MediaError('media_in_use', 'posts still use this media asset');
  await setColumns(trx, target)
    .set({ ...WAIT_AGAIN, deleted_at: sql<Date>`now()`, updated_at: sql<Date>`now()` })
    .execute();
  await auditMedia(trx, ctx, target, 'media.deleted');
}

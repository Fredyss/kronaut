import { createHash, randomBytes } from 'node:crypto';
import { encodePublicId } from '@kronaut/core';
import { db, ownerId, store, workspaceId } from '../testing.ts';

export async function insertFile(columns: { kind: string; mime: string; bytes?: number }) {
  const content = randomBytes(columns.bytes ?? 1000);
  const sha256 = createHash('sha256').update(content).digest();
  const key = randomBytes(32).toString('hex');
  await store.put(key, content, sha256);
  const { id } = await db.withTenant(workspaceId, { kind: 'user', id: ownerId }, (trx) =>
    trx
      .insertInto('media_assets')
      .values({
        workspace_id: workspaceId,
        state: 'ready',
        storage_key: key,
        sha256,
        width: 1080,
        height: 1920,
        bytes: content.byteLength,
        ...(columns.kind === 'video' ? { duration_ms: 10_000 } : {}),
        ...columns,
      })
      .returning('id')
      .executeTakeFirstOrThrow(),
  );
  return encodePublicId('media', id);
}

export const image = (mime = 'image/jpeg', bytes = 1000) =>
  insertFile({ kind: 'image', mime, bytes });

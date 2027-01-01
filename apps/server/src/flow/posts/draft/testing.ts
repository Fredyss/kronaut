import { randomBytes } from 'node:crypto';
import { encodePublicId } from '@kronaut/core';
import { db, ownerId, workspaceId } from '../testing.ts';

export async function insertFile(columns: { kind: string; mime: string; bytes?: number }) {
  const { id } = await db.withTenant(workspaceId, { kind: 'user', id: ownerId }, (trx) =>
    trx
      .insertInto('media_assets')
      .values({
        workspace_id: workspaceId,
        state: 'ready',
        storage_key: randomBytes(32).toString('hex'),
        sha256: randomBytes(32),
        width: 1080,
        height: 1920,
        bytes: 1000,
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

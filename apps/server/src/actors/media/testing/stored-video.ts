import { randomBytes } from 'node:crypto';
import { encodePublicId } from '@kronaut/core';
import type { Database } from '@kronaut/db';
import { storageKey } from '@kronaut/media';
import { POSTER_TRANSFORM } from '../../../records/original-availability/thumbnail.ts';
import { asUser, type Tenant } from './db.ts';

export interface InsertedVideo {
  readonly uuid: string;
  readonly id: string;
  readonly key: string;
  readonly poster: string;
}

// Rows only: nothing lies in the store.
export async function insertVideo(
  db: Database,
  tenant: Tenant,
  columns: Record<string, unknown> = {},
): Promise<InsertedVideo> {
  const { workspaceId } = tenant;
  const key = storageKey(workspaceId, randomBytes(32));
  const poster = storageKey(workspaceId, randomBytes(32));
  const uuid = await db.withTenant(workspaceId, asUser(tenant), async (trx) => {
    const { id } = await trx
      .insertInto('media_assets')
      .values({
        ...{ workspace_id: workspaceId, kind: 'video', state: 'ready' },
        ...{ storage_key: key, sha256: randomBytes(32), mime: 'video/mp4', bytes: '10' },
        ...{ width: 640, height: 360, duration_ms: 4000, original_name: 'Leto.mov' },
        ...columns,
      })
      .returning('id')
      .executeTakeFirstOrThrow();
    await trx
      .insertInto('media_renditions')
      .values({
        ...{ workspace_id: workspaceId, media_asset_id: id, purpose: 'thumb_768' },
        ...{ transform_hash: POSTER_TRANSFORM, storage_key: poster, sha256: randomBytes(32) },
        ...{ mime: 'image/webp', bytes: '3' },
      })
      .execute();
    return id;
  });
  return { uuid, id: encodePublicId('media', uuid), key, poster };
}

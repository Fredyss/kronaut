import type { TenantDb } from '@kronaut/db';
import type { MediaStore } from '@kronaut/media';
import type { WorkspaceFiles } from '../../flow/workspace-deletion/finish.ts';
import type { Staging } from './staging.ts';

const PAGE = 200;
const STAGED = /^[0-9a-f]{64}$/;

export interface MediaFilesDeps {
  readonly store: MediaStore;
  readonly staging: Staging;
}

async function keysAfter(trx: TenantDb, workspaceId: string, after: string): Promise<string[]> {
  const renditions = trx
    .selectFrom('media_renditions')
    .select('storage_key')
    .where('workspace_id', '=', workspaceId)
    .where('storage_key', '>', after);
  const logos = trx
    .selectFrom('brand_logos')
    .select('storage_key')
    .where('workspace_id', '=', workspaceId)
    .where('storage_key', '>', after);
  const rows = await trx
    .selectFrom('media_assets')
    .select('storage_key')
    .where('workspace_id', '=', workspaceId)
    .where('storage_key', '>', after)
    .union(renditions)
    .union(logos)
    .orderBy('storage_key')
    .limit(PAGE)
    .execute();
  return rows.map((row) => row.storage_key);
}

// The rows stay until the workspace goes, so a run that dies here loses no key.
export function mediaFiles({ store, staging }: MediaFilesDeps): WorkspaceFiles {
  return {
    async removePage(trx, workspaceId, after) {
      const keys = await keysAfter(trx, workspaceId, after);
      for (const key of keys) {
        await store.delete(key);
        if (STAGED.test(key)) await staging.remove(key);
      }
      return keys.length < PAGE ? null : (keys.at(-1) ?? null);
    },
  };
}

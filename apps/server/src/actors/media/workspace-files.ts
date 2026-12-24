import type { Actor, Database } from '@kronaut/db';
import type { MediaStore } from '@kronaut/media';
import type { WorkspaceFiles } from '../../flow/workspace-deletion/finish.ts';
import type { Staging } from './staging.ts';

const SYSTEM: Actor = { kind: 'system' };
const PAGE = 1000;
const STAGED = /^[0-9a-f]{64}$/;

export interface MediaFilesDeps {
  readonly db: Database;
  readonly store: MediaStore;
  readonly staging: Staging;
}

async function keysAfter(db: Database, workspaceId: string, after: string): Promise<string[]> {
  return await db.withTenant(workspaceId, SYSTEM, async (trx) => {
    const renditions = trx
      .selectFrom('media_renditions')
      .select('storage_key')
      .where('workspace_id', '=', workspaceId)
      .where('storage_key', '>', after);
    const rows = await trx
      .selectFrom('media_assets')
      .select('storage_key')
      .where('workspace_id', '=', workspaceId)
      .where('storage_key', '>', after)
      .union(renditions)
      .orderBy('storage_key')
      .limit(PAGE)
      .execute();
    return rows.map((row) => row.storage_key);
  });
}

// The rows stay until the workspace goes, so a run that dies here loses no key.
export function mediaFiles({ db, store, staging }: MediaFilesDeps): WorkspaceFiles {
  return {
    async removeAll(workspaceId) {
      let after = '';
      for (;;) {
        const keys = await keysAfter(db, workspaceId, after);
        for (const key of keys) {
          await store.delete(key);
          if (STAGED.test(key)) await staging.remove(key);
        }
        after = keys.at(-1) ?? '';
        if (keys.length < PAGE) return;
      }
    },
  };
}

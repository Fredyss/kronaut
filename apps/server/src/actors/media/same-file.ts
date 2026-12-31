import type { TenantDb } from '@kronaut/db';
import { storageKey } from '@kronaut/media';

export type IsStored = (sha256: Buffer) => Promise<boolean>;

// What "Download" hands out is the converted file, and converting it again gives other bytes. So
// a match on it is stored as it is and doesn't become a second medium.
export async function hasConverted(
  trx: TenantDb,
  { workspaceId, kind }: { readonly workspaceId: string; readonly kind: 'image' | 'video' },
  sha256: Buffer,
): Promise<boolean> {
  const row = await trx
    .selectFrom('media_assets')
    .select('id')
    .where('workspace_id', '=', workspaceId)
    .where('storage_key', '=', storageKey(workspaceId, sha256))
    .where('kind', '=', kind)
    .where('state', '=', 'ready')
    .executeTakeFirst();
  return row !== undefined;
}

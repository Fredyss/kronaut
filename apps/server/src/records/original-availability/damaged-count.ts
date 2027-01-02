import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';

export interface DamagedCount {
  readonly kind: 'original' | 'thumbnail' | 'logo';
  readonly files: number;
  readonly since: Date;
}

// The marked files of one workspace. Nobody misses the file of a deleted medium.
export async function countDamaged(trx: TenantDb, workspaceId: string): Promise<DamagedCount[]> {
  const { rows } = await sql<DamagedCount>`
    select m.kind, count(*)::int as files, min(m.damaged_at) as since
      from (select 'original' as kind, damaged_at from media_assets
             where workspace_id = ${workspaceId} and damaged_at is not null and state = 'ready'
               and original_purged_at is null and deleted_at is null
            union all
            select 'thumbnail', r.damaged_at from media_renditions r
              join media_assets a on a.workspace_id = r.workspace_id and a.id = r.media_asset_id
             where r.workspace_id = ${workspaceId} and r.damaged_at is not null and a.deleted_at is null
            union all
            select 'logo', damaged_at from brand_logos
             where workspace_id = ${workspaceId} and damaged_at is not null) m
     group by m.kind`.execute(trx);
  return rows;
}

interface StoredFileRow {
  readonly sha256: Buffer | null;
  readonly isDamaged: boolean;
}

// Of those files that have a row, in every workspace that the database user may read.
export async function storedFileRows(
  trx: TenantDb,
  keys: readonly string[],
): Promise<ReadonlyMap<string, StoredFileRow>> {
  const { rows } = await sql<StoredFileRow & { readonly storage_key: string }>`
    select storage_key, sha256, bool_or(damaged_at is not null) as "isDamaged"
      from (select storage_key, sha256, damaged_at from media_assets where storage_key = any(${keys})
            union all
            select storage_key, sha256, damaged_at from media_renditions where storage_key = any(${keys})
            union all
            select storage_key, sha256, damaged_at from brand_logos where storage_key = any(${keys})) f
     group by storage_key, sha256`.execute(trx);
  return new Map(rows.map(({ storage_key, ...row }) => [storage_key, row]));
}

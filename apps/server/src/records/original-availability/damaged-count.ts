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

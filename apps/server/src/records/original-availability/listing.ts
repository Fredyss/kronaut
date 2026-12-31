import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import { graceOver } from '../../base/workspaces/open.ts';
import type { StoredFile } from './stored-files.ts';

export const PAGE = 200;

interface Named {
  readonly workspaceId: string;
  readonly key: string;
}

export interface ExpectedFile extends StoredFile {
  readonly mediaId: string | null;
}

export interface ClearedFile extends Named {
  readonly kind: 'cleared';
  readonly mediaId: string;
  readonly sha256: Buffer;
}

export interface RejectedUpload extends Named {
  readonly kind: 'rejected';
}

// What a row says about its file. An expected one should be there, a cleared one should not, and a rejected upload
// has none in the store, only the parts it was sent in.
export type ListedFile = ExpectedFile | ClearedFile | RejectedUpload;

export function isExpected(file: ListedFile): file is ExpectedFile {
  return file.kind !== 'cleared' && file.kind !== 'rejected';
}

export interface Listing {
  readonly workspaceId: string;
  readonly after: string;
  readonly only: 'marked' | 'all';
}

// In the order of the storage keys, which no two rows share. Nothing once the 7 days of a closed workspace are over,
// because its files are being removed.
export async function filesAfter(
  trx: TenantDb,
  { workspaceId, after, only }: Listing,
): Promise<ListedFile[]> {
  const { rows } = await sql<Omit<ExpectedFile, 'workspaceId'>>`
    select f.* from (
      select case when state = 'rejected' then 'rejected'
                  when original_purged_at is not null then 'cleared' else 'original' end as kind,
             id as "mediaId", storage_key as key, sha256, damaged_at is not null as marked
        from media_assets where workspace_id = ${workspaceId} and state in ('ready','rejected')
      union all
      select 'thumbnail', media_asset_id, storage_key, sha256, damaged_at is not null
        from media_renditions where workspace_id = ${workspaceId}
      union all
      select 'logo', null, storage_key, sha256, damaged_at is not null
        from brand_logos where workspace_id = ${workspaceId}) f
     where f.key > ${after}
       and ${only === 'all' ? sql`true` : sql`f.marked and f.kind in ('original','thumbnail','logo')`}
       and exists (select 1 from workspaces where id = ${workspaceId} and not ${graceOver()})
     order by f.key limit ${PAGE}`.execute(trx);
  return rows.map((row) => ({ ...row, workspaceId }) as ListedFile);
}

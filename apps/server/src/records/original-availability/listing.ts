import type { TenantDb } from '@kronaut/db';
import { type RawBuilder, sql } from 'kysely';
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
// has none in the store, only the parts it was sent in. A video whose clearing has only begun isn't listed, because the
// task media_clearing ends it.
export type ListedFile = ExpectedFile | ClearedFile | RejectedUpload;

export function isExpected(file: ListedFile): file is ExpectedFile {
  return file.kind !== 'cleared' && file.kind !== 'rejected';
}

export interface Listing {
  readonly workspaceId: string;
  readonly after: string;
  // Lately: marked less than 7 days ago.
  readonly only: 'marked' | 'lately' | 'all';
}

const WANTED = {
  all: sql`true`,
  marked: sql`f.damaged_at is not null and f.kind in ('original','thumbnail','logo')`,
  lately: sql`f.damaged_at > now() - interval '7 days' and f.kind in ('original','thumbnail','logo')`,
} as const;

// Nothing once the 7 days of a closed workspace are over, because its files are being removed.
async function filesOf(
  trx: TenantDb,
  workspaceId: string,
  wanted: RawBuilder<unknown>,
): Promise<ListedFile[]> {
  const { rows } = await sql<Omit<ExpectedFile, 'workspaceId'>>`
    select f.kind, f."mediaId", f.key, f.sha256, f.damaged_at is not null as marked from (
      select case when state = 'rejected' then 'rejected'
                  when original_purged_at is not null then 'cleared' else 'original' end as kind,
             id as "mediaId", storage_key as key, sha256, damaged_at
        from media_assets where workspace_id = ${workspaceId} and state in ('ready','rejected')
         and (original_purged_at is null or original_removed_at is not null)
      union all
      select 'thumbnail', media_asset_id, storage_key, sha256, damaged_at
        from media_renditions where workspace_id = ${workspaceId}
      union all
      select 'logo', null, storage_key, sha256, damaged_at
        from brand_logos where workspace_id = ${workspaceId}) f
     where ${wanted}
       and exists (select 1 from workspaces where id = ${workspaceId} and not ${graceOver()})
     order by f.key limit ${PAGE}`.execute(trx);
  return rows.map((row) => ({ ...row, workspaceId }) as ListedFile);
}

// In the order of the storage keys, which no two rows share.
export async function filesAfter(
  trx: TenantDb,
  { workspaceId, after, only }: Listing,
): Promise<ListedFile[]> {
  return await filesOf(trx, workspaceId, sql`f.key > ${after} and ${WANTED[only]}`);
}

// Whether a file that was listed a while ago should still be there.
export async function stillExpected(trx: TenantDb, file: ExpectedFile): Promise<boolean> {
  const [now] = await filesOf(trx, file.workspaceId, sql`f.key = ${file.key}`);
  return now?.kind === file.kind;
}

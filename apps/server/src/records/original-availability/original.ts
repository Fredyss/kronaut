import type { TenantDb } from '@kronaut/db';
import * as z from 'zod';

const ORIGINAL_STATES = ['stored', 'cleared'] as const;

export type OriginalState = (typeof ORIGINAL_STATES)[number];

export const OriginalSchema = z
  .enum(ORIGINAL_STATES)
  .nullable()
  .describe(
    "stored: the file can be used and downloaded. cleared: it was deleted after publishing, and what is left is its data and a video's thumbnail; uploading the same file again brings it back. null until an upload is converted.",
  );

export const ORIGINAL_COLUMNS = ['state', 'original_purged_at'] as const;

export interface OriginalRow {
  readonly state: string | null;
  readonly original_purged_at: Date | null;
}

// Null until the upload is converted: there is no original yet.
export function originalOf(row: OriginalRow): OriginalState | null {
  if (row.state !== 'ready') return null;
  return row.original_purged_at === null ? 'stored' : 'cleared';
}

// Waits out whoever holds a row FOR UPDATE, as a library delete does until it commits, and keeps the
// next one waiting until this transaction ends. So an update that takes the original away has to lock
// the row FOR UPDATE first; a plain one would pass. A deleted medium is left out.
export async function holdOriginals(
  trx: TenantDb,
  workspaceId: string,
  assetIds: readonly string[],
): Promise<ReadonlyMap<string, OriginalState | null>> {
  if (assetIds.length === 0) return new Map();
  const rows = await trx
    .selectFrom('media_assets')
    .select(['id', ...ORIGINAL_COLUMNS])
    .where('workspace_id', '=', workspaceId)
    .where('id', 'in', assetIds)
    .where('deleted_at', 'is', null)
    .orderBy('id')
    .forKeyShare()
    .execute();
  return new Map(rows.map((row) => [row.id, originalOf(row)]));
}

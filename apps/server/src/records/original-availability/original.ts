import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import * as z from 'zod';
import { WAIT_AGAIN, waitAgain } from './wait.ts';

const ORIGINAL_STATES = ['stored', 'cleared', 'damaged'] as const;

export type OriginalState = (typeof ORIGINAL_STATES)[number];

export const OriginalSchema = z
  .enum(ORIGINAL_STATES)
  .nullable()
  .describe(
    "stored: the file can be used and downloaded. cleared: it was deleted after publishing, and what is left is its data and a video's thumbnail; uploading the same file again brings it back. damaged: when it was last read, the file was missing or not what was saved; it is read again before a post is scheduled or published with it, and uploading the same file again puts it back. null until an upload is converted.",
  );

export const ORIGINAL_COLUMNS = ['state', 'original_purged_at'] as const;

export const SHOWN_COLUMNS = [...ORIGINAL_COLUMNS, 'damaged_at'] as const;

// For a row of media_assets whose file is good and in its place again, whatever was wrong with it. Its wait begins anew.
export const PUT_BACK = {
  original_purged_at: null,
  original_removed_at: null,
  damaged_at: null,
  ...WAIT_AGAIN,
} as const;

// For a row of media_assets in the query: its original should be in the store.
export const ORIGINAL_STORED = sql<boolean>`(state = 'ready' and original_purged_at is null)`;

export interface OriginalRow {
  readonly state: string | null;
  readonly original_purged_at: Date | null;
}

export interface ShownRow extends OriginalRow {
  readonly damaged_at: Date | null;
}

type Kept = Exclude<OriginalState, 'damaged'>;

// Null until the upload is converted: there is no original yet. Says nothing about a mark, because that is a note from
// the last look: whoever needs the file asks stored-files.ts.
export function originalOf(row: OriginalRow): Kept | null {
  if (row.state !== 'ready') return null;
  return row.original_purged_at === null ? 'stored' : 'cleared';
}

// For showing only, with the note.
export function shownOriginal(row: ShownRow): OriginalState | null {
  const original = originalOf(row);
  return original === 'stored' && row.damaged_at !== null ? 'damaged' : original;
}

// For whatever starts to use the media. Waits out whoever holds a row FOR UPDATE, as a library delete does until it
// commits, and keeps the next one waiting until this transaction ends. So an update that takes the original away has to
// lock the row FOR UPDATE first; a plain one would pass. A video that waits to be cleared starts its wait again. A
// deleted medium is left out. `moments` are those of the videos that a cover is taken out of.
export async function holdOriginals(
  trx: TenantDb,
  workspaceId: string,
  assetIds: readonly string[],
  moments: readonly string[] = [],
): Promise<ReadonlyMap<string, Kept | null>> {
  if (assetIds.length === 0) return new Map();
  const rows = await trx
    .selectFrom('media_assets')
    .select(['id', 'free_since', ...ORIGINAL_COLUMNS])
    .where('workspace_id', '=', workspaceId)
    .where('id', 'in', assetIds)
    .where('deleted_at', 'is', null)
    .orderBy('id')
    .forKeyShare()
    .execute();
  const waiting = rows.filter((row) => row.free_since !== null).map((row) => row.id);
  const taken = moments.filter((id) => rows.some((row) => row.id === id));
  await waitAgain(trx, workspaceId, waiting, taken);
  return new Map(rows.map((row) => [row.id, originalOf(row)]));
}

import { toDate } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { Temporal } from 'temporal-polyfill';

const WEEK_HOURS = 7 * 24;
// A read up to a day late still speaks for the first week, so posts are compared at about the same age.
export const SETTLED_HOURS = WEEK_HOURS + 24;

export interface ReadRow {
  readonly destinationId: string;
  readonly publishedAt: Temporal.Instant;
}

function atOneWeek({ publishedAt }: ReadRow, now: Temporal.Instant): boolean {
  const from = publishedAt.add({ hours: WEEK_HOURS });
  const until = publishedAt.add({ hours: SETTLED_HOURS });
  return Temporal.Instant.compare(now, from) >= 0 && Temporal.Instant.compare(now, until) <= 0;
}

// Snapshots hold only changes, so a read that found the same numbers leaves no other trace.
export async function markWeekRead(
  trx: TenantDb,
  { workspaceId, now }: { readonly workspaceId: string; readonly now: Temporal.Instant },
  read: readonly ReadRow[],
): Promise<void> {
  const ids = read.filter((row) => atOneWeek(row, now)).map((row) => row.destinationId);
  if (ids.length === 0) return;
  await trx
    .updateTable('destination_metric_pulls')
    .set({ week_read_at: toDate(now) })
    .where('workspace_id', '=', workspaceId)
    .where('destination_id', 'in', ids)
    .execute();
}

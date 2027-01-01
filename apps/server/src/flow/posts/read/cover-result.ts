import type { TenantDb } from '@kronaut/db';
import * as z from 'zod';
import { iso } from '../../../base/http/time.ts';
import { COVER_HOURS, underWay } from '../../../records/video-covers/covers.ts';
import { COVER_ENDS } from '../../../records/video-covers/ends.ts';

const HOUR_MS = 3_600_000;

export const CoverResultSchema = z
  .object({
    state: z.enum(['waiting', 'set', 'not_set', 'unclear', 'stopped']),
    reason: z.enum(COVER_ENDS).nullable().describe('Why it ended without being set.'),
    waitsFor: z
      .enum(['processing', 'network', 'quota', 'unclear', 'channel', 'app'])
      .nullable()
      .describe(
        'What the last try ran into; null before the first one, while a try is under way and once it ended.',
      ),
    maybeSet: z
      .boolean()
      .describe('Whether it is unclear if the cover was set, after an answer or during a try.'),
    stopping: z
      .boolean()
      .describe('Whether it ends after the try that is under way, unless that one sets it.'),
    until: z.iso.datetime().describe('Kronaut stops trying at this time.'),
  })
  .nullable()
  .describe(
    "The result of the video's cover on a network that takes it only once the video is live (ADR-0129); null when there is none. It never changes the destination's state.",
  );

export type CoverResult = z.output<typeof CoverResultSchema>;

export async function loadCoverResults(
  trx: TenantDb,
  workspaceId: string,
  destinationIds: readonly string[],
): Promise<ReadonlyMap<string, CoverResult>> {
  if (destinationIds.length === 0) return new Map();
  const rows = await trx
    .selectFrom('destination_covers')
    .select(['destination_id', 'state', 'reason', 'waits_for', 'doubt', 'ends_as', 'sent_at'])
    .select(underWay().as('under_way'))
    .where('workspace_id', '=', workspaceId)
    .where('destination_id', 'in', destinationIds)
    .execute();
  return new Map(
    rows.map((row) => [
      row.destination_id,
      CoverResultSchema.parse({
        state: row.state,
        reason: row.reason,
        waitsFor: row.state !== 'waiting' || row.under_way ? null : row.waits_for,
        maybeSet: row.doubt && row.state !== 'not_set',
        stopping: row.ends_as !== null,
        until: iso(new Date(row.sent_at.getTime() + COVER_HOURS * HOUR_MS)),
      }),
    ]),
  );
}

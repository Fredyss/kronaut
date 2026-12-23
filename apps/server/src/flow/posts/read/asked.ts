import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import * as z from 'zod';
import { plainLocal } from '../../../base/http/time.ts';

export const PostAskSchema = z
  .object({
    state: z.enum(['open', 'approved']),
    scheduleLocal: z.iso.datetime({ local: true }).nullable(),
    scheduleTz: z.string().nullable(),
  })
  .nullable()
  .describe(
    'The approval request the post still waits on: open, or approved while nothing of the post is scheduled yet and nothing changed since. scheduleLocal and scheduleTz are the time it asks for, null when it asks for none. null when the post has no such request.',
  );

type PostAsk = z.output<typeof PostAskSchema>;

// Every edit, schedule, unschedule and cancel raises posts.version, so an equal version is an approval of the post as it is now.
export const APPROVED_AS_IS = sql<boolean>`(r.state = 'approved' AND r.post_version = p.version
  AND p.publish_summary = 'draft')`;

export async function loadAsks(
  trx: TenantDb,
  workspaceId: string,
  ids: readonly string[],
): Promise<Map<string, PostAsk>> {
  const rows = await trx
    .selectFrom('approval_requests as r')
    .innerJoin('posts as p', (join) =>
      join.onRef('p.workspace_id', '=', 'r.workspace_id').onRef('p.id', '=', 'r.post_id'),
    )
    .leftJoin('approval_request_destinations as rd', (join) =>
      join
        .onRef('rd.workspace_id', '=', 'r.workspace_id')
        .onRef('rd.request_id', '=', 'r.id')
        .on('rd.schedule_bound', '=', true),
    )
    .distinctOn('r.post_id')
    .select(['r.post_id', 'r.state', 'rd.shown_local', 'rd.shown_tz'])
    .where('r.workspace_id', '=', workspaceId)
    .where('r.post_id', 'in', ids)
    .where((eb) => eb.or([eb('r.state', '=', 'open'), APPROVED_AS_IS]))
    .orderBy('r.post_id')
    .execute();
  return new Map(
    rows.map((row) => [
      row.post_id,
      PostAskSchema.parse({
        state: row.state,
        scheduleLocal: plainLocal(row.shown_local),
        scheduleTz: row.shown_tz,
      }),
    ]),
  );
}

import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import { insertForMembers } from '../../../records/notifications/write.ts';
import type { CoverKey } from '../../../records/video-covers/covers.ts';

const NO_VIDEO: ReadonlySet<string> = new Set(['video_failed', 'video_rejected', 'video_gone']);

async function videoUrl(trx: TenantDb, key: CoverKey): Promise<string | null> {
  const sent = await trx
    .selectFrom('destination_sends')
    .select('remote_url')
    .where('workspace_id', '=', key.workspaceId)
    .where('destination_id', '=', key.destinationId)
    .where('position', '=', 0)
    .where('state', '=', 'confirmed')
    .executeTakeFirst();
  return sent?.remote_url ?? null;
}

// The people who hear about a failed post, once for each send of the video. Nobody hears about a deleted one, whose
// cover only stops being open.
export async function tellCover(
  trx: TenantDb,
  key: CoverKey,
  postId: string | null,
): Promise<void> {
  const { workspaceId, destinationId } = key;
  const told = await trx
    .updateTable('destination_covers')
    .set({ told_at: sql<Date>`now()` })
    .where('workspace_id', '=', workspaceId)
    .where('destination_id', '=', destinationId)
    .where('state', 'in', ['not_set', 'unclear'])
    .where('told_at', 'is', null)
    .returning(['state', 'reason', 'send_id'])
    .executeTakeFirst();
  if (told === undefined || postId === null) return;
  const dest = await trx
    .selectFrom('post_destinations')
    .select(['provider', 'social_account_id'])
    .where('workspace_id', '=', workspaceId)
    .where('id', '=', destinationId)
    .executeTakeFirstOrThrow();
  const url = NO_VIDEO.has(told.reason ?? '') ? null : await videoUrl(trx, key);
  await insertForMembers(trx, {
    workspaceId,
    kind: `cover.${told.state}`,
    dedupeKey: `cover.${destinationId}.${told.send_id ?? 'unknown'}`,
    payload: {
      provider: dest.provider,
      socialAccountId: dest.social_account_id,
      reason: `cover_${told.reason}`,
      ...(url === null ? {} : { url }),
    },
    postId,
    destinationId,
    incidentId: null,
    audience: { kind: 'watchers' },
  });
}

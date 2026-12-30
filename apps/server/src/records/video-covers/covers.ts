import type { PostTypeSpec } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';

export const COVER_HOURS = 24;
export const COVER_TRIES = 10;
// Longer than a try can take. One that is older ended with its process.
const TRY_MINUTES = 5;

export interface CoverKey {
  readonly workspaceId: string;
  readonly destinationId: string;
}

export type CoverWait = 'processing' | 'network' | 'quota' | 'unclear' | 'channel' | 'app';

// Here the network itself has answered, so an earlier unclear answer no longer counts.
const LAST_WORD = [
  'not_allowed',
  'picture_refused',
  'video_failed',
  'video_rejected',
  'video_gone',
] as const;
const UNCLEAR = ['restored'] as const;
const STOPPED = ['person', 'post_deleted'] as const;
const NOT_SET = [
  'time_up',
  'tries_used',
  'file_changed',
  'video_unknown',
  'workspace_closed',
  'right_ended',
] as const;

export const COVER_ENDS = [...LAST_WORD, ...UNCLEAR, ...STOPPED, ...NOT_SET] as const;
export type VideoCoverEnd = (typeof COVER_ENDS)[number];

export function setsCoverLater(postType: PostTypeSpec): boolean {
  return postType.media.video?.cover?.afterwards === true;
}

const among = (list: readonly string[], end: string) => list.includes(end);

function stateAtEnd(end: VideoCoverEnd, doubt: boolean): 'not_set' | 'unclear' | 'stopped' {
  if (among(STOPPED, end)) return 'stopped';
  if (among(UNCLEAR, end)) return 'unclear';
  return doubt && !among(LAST_WORD, end) ? 'unclear' : 'not_set';
}

export function selectCovers(trx: TenantDb, workspaceId: string) {
  return trx
    .selectFrom('destination_covers')
    .select([
      'destination_id',
      'send_id',
      'sent_at',
      'state',
      'reason',
      'doubt',
      'tries',
      'try_id',
      'told_at',
    ])
    .select([
      sql<VideoCoverEnd | null>`ends_as`.as('ends_as'),
      sql<boolean>`coalesce(try_at > now() - make_interval(mins => ${TRY_MINUTES}), false)`.as(
        'under_way',
      ),
      sql<boolean>`now() >= sent_at + make_interval(hours => ${COVER_HOURS})`.as('time_up'),
      sql<boolean>`next_at <= now()`.as('due'),
    ])
    .where('workspace_id', '=', workspaceId);
}

export type CoverRow = Awaited<ReturnType<ReturnType<typeof selectCovers>['execute']>>[number];

// After the post and the destination, as every other lock below them.
export async function lockCover(
  trx: TenantDb,
  { workspaceId, destinationId }: CoverKey,
): Promise<CoverRow | undefined> {
  return await selectCovers(trx, workspaceId)
    .where('destination_id', '=', destinationId)
    .forUpdate()
    .executeTakeFirst();
}

export function coverRow(trx: TenantDb, { workspaceId, destinationId }: CoverKey) {
  return trx
    .updateTable('destination_covers')
    .where('workspace_id', '=', workspaceId)
    .where('destination_id', '=', destinationId)
    .where('state', '=', 'waiting');
}

// What a waiting cover looks like once it ended without being set.
export function ended(end: VideoCoverEnd, doubt: boolean) {
  return {
    state: stateAtEnd(end, doubt),
    reason: end,
    try_id: null,
    try_at: null,
    ends_as: null,
    settled_at: sql<Date>`now()`,
  };
}

// A call that is under way finishes, and its answer counts, so the end waits for it.
export async function endVideoCover(
  trx: TenantDb,
  key: CoverKey,
  cover: CoverRow,
  end: VideoCoverEnd,
): Promise<void> {
  if (cover.state !== 'waiting') return;
  const { ends_as: earlier, under_way: underWay } = cover;
  const set = underWay ? { ends_as: earlier ?? end } : ended(earlier ?? end, cover.doubt);
  await coverRow(trx, key).set(set).execute();
}

export async function endCoversOf(
  trx: TenantDb,
  workspaceId: string,
  end: VideoCoverEnd,
  destinationIds?: readonly string[],
): Promise<void> {
  if (destinationIds?.length === 0) return;
  let waiting = selectCovers(trx, workspaceId).where('state', '=', 'waiting');
  if (destinationIds !== undefined) {
    waiting = waiting.where('destination_id', 'in', destinationIds);
  }
  for (const cover of await waiting.orderBy('destination_id').forUpdate().execute()) {
    await endVideoCover(trx, { workspaceId, destinationId: cover.destination_id }, cover, end);
  }
}

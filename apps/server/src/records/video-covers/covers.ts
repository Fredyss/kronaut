import type { PostTypeSpec } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import { ended, type VideoCoverEnd } from './ends.ts';

export const COVER_HOURS = 24;
export const COVER_TRIES = 10;
// Longer than a try can take. One that is older ended with its process.
const TRY_MINUTES = 5;

export interface CoverKey {
  readonly workspaceId: string;
  readonly destinationId: string;
}

export type CoverWait = 'processing' | 'network' | 'quota' | 'unclear' | 'channel' | 'app';

export function setsCoverLater(postType: PostTypeSpec): boolean {
  return postType.media.video?.cover?.afterwards === true;
}

export function underWay() {
  return sql<boolean>`coalesce(try_at > now() - make_interval(mins => ${TRY_MINUTES}), false)`;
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
      underWay().as('under_way'),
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

// A call that is under way finishes, and its answer counts, so the end waits for it.
export async function endVideoCover(
  trx: TenantDb,
  key: CoverKey,
  cover: CoverRow,
  end: VideoCoverEnd,
): Promise<void> {
  if (cover.state !== 'waiting') return;
  const { ends_as: earlier } = cover;
  const set = cover.under_way ? { ends_as: earlier ?? end } : ended(earlier ?? end, cover.doubt);
  await coverRow(trx, key).set(set).execute();
}

// Before the covers below them, in one order, as whoever looks at or tries a cover locks its post first.
export async function lockPostsOfCovers(
  trx: TenantDb,
  workspaceId: string,
  postIds: Iterable<string>,
): Promise<void> {
  const ids = [...new Set(postIds)];
  if (ids.length === 0) return;
  await trx
    .selectFrom('posts')
    .select('id')
    .where('workspace_id', '=', workspaceId)
    .where('id', 'in', ids)
    .orderBy('id')
    .forNoKeyUpdate()
    .execute();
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

import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import { insertForMembers } from './write.ts';

export type ReviewKind =
  | 'review_link.commented'
  | 'review_link.approved'
  | 'review_link.rejected'
  | 'review_link.changes_requested';

export interface ReviewNotice {
  readonly workspaceId: string;
  readonly kind: ReviewKind;
  readonly dedupeKey: string;
  readonly postId: string;
  readonly linkCreatorId: string;
  readonly requestId: string | null;
}

// A key's request goes to its sponsor, the person who answers for it; a comment goes to the requester of the open request.
async function requesterOf(trx: TenantDb, notice: ReviewNotice): Promise<string | null> {
  let query = trx
    .selectFrom('approval_requests as r')
    .leftJoin('access_grants as g', (join) =>
      join
        .onRef('g.workspace_id', '=', 'r.workspace_id')
        .onRef('g.id', '=', 'r.requested_by_grant_id'),
    )
    .select(sql<string | null>`coalesce(r.requested_by_user_id, g.sponsor_user_id)`.as('user_id'))
    .where('r.workspace_id', '=', notice.workspaceId)
    .where('r.post_id', '=', notice.postId);
  query =
    notice.requestId === null
      ? query.where('r.state', '=', 'open')
      : query.where('r.id', '=', notice.requestId);
  const row = await query.executeTakeFirst();
  return row?.user_id ?? null;
}

// The payload names the post's first channel, so the scope filter on list and email applies to it.
export async function notifyReview(trx: TenantDb, notice: ReviewNotice): Promise<void> {
  const { workspaceId, postId } = notice;
  const channel = await trx
    .selectFrom('post_destinations')
    .select(['provider', 'social_account_id'])
    .where('workspace_id', '=', workspaceId)
    .where('post_id', '=', postId)
    .orderBy('created_at')
    .orderBy('id')
    .executeTakeFirst();
  if (channel === undefined) return;
  const requester = await requesterOf(trx, notice);
  const userIds = [...new Set([notice.linkCreatorId, ...(requester === null ? [] : [requester])])];
  await insertForMembers(trx, {
    workspaceId,
    kind: notice.kind,
    dedupeKey: notice.dedupeKey,
    payload: {
      provider: channel.provider,
      socialAccountId: channel.social_account_id,
      reason: null,
    },
    postId,
    destinationId: null,
    incidentId: null,
    audience: { kind: 'users', userIds },
  });
}

import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import { HttpError } from '../../../base/http/errors.ts';
import type { RequestContext } from '../../../base/http/request.ts';
import { type CommentDto, listComments } from '../../../records/comments/comments.ts';
import { writeComment } from '../../../records/comments/write.ts';
import { notifyReview } from '../../../records/notifications/review.ts';
import { actingReviewer, currentSession, linkFacts } from './session.ts';

function viewOf(ctx: RequestContext, postId: string) {
  const reviewer = actingReviewer(ctx);
  return { workspaceId: reviewer.workspaceId, postId, reviewLinkId: reviewer.reviewerId };
}

export async function reviewerComments(
  trx: TenantDb,
  ctx: RequestContext,
  postId: string,
): Promise<CommentDto[]> {
  const view = viewOf(ctx, postId);
  ctx.authorize('comments:read', { workspaceId: view.workspaceId, postId });
  return await listComments(trx, view);
}

const COMMENTS_PER_HOUR = 30;
const NOTICE_WINDOW_MS = 60 * 60 * 1000;

// Counted from the link's audit trail under the link's lock, so neither new sessions nor parallel requests buy more.
async function refuseFlood(trx: TenantDb, workspaceId: string, linkId: string): Promise<void> {
  const row = await trx
    .selectFrom('audit_events')
    .select(sql<number>`count(*)::int`.as('n'))
    .select(
      sql<number>`coalesce(ceil(extract(epoch from min(occurred_at) + interval '1 hour' - now())), 0)::int`.as(
        'wait',
      ),
    )
    .where('workspace_id', '=', workspaceId)
    .where('actor_id', '=', linkId)
    .where('action', '=', 'comment.created')
    .where('occurred_at', '>', sql<Date>`now() - interval '1 hour'`)
    .executeTakeFirstOrThrow();
  if (row.n >= COMMENTS_PER_HOUR) {
    throw new HttpError('rate_limited', 'Too many comments through this link. Try again later.', {
      retryAfterSeconds: Math.max(row.wait, 1),
    });
  }
}

export interface ReviewerComment {
  readonly postId: string;
  readonly body: string;
  readonly parentId?: string;
}

// One notice per link and post an hour, so a burst of comments sends one email, not one per comment.
// The comment carries whether this session checked the code, so a member can weigh it (ADR-0090).
export async function commentAsReviewer(
  trx: TenantDb,
  ctx: RequestContext,
  key: Uint8Array,
  input: ReviewerComment,
): Promise<CommentDto> {
  const reviewer = actingReviewer(ctx);
  const view = viewOf(ctx, input.postId);
  ctx.authorize('comments:write', { workspaceId: view.workspaceId, postId: input.postId });
  const link = await linkFacts(trx, reviewer);
  await refuseFlood(trx, view.workspaceId, reviewer.reviewerId);
  const session = await currentSession(trx, ctx, key, false);
  const comment = await writeComment(trx, ctx, {
    view,
    author: {
      kind: 'reviewer',
      linkId: reviewer.reviewerId,
      name: link.invitee_name,
      verifiedAt: reviewer.otpVerified ? session.verified_at : null,
    },
    body: input.body,
    ...(input.parentId === undefined ? {} : { parentId: input.parentId }),
  });
  await notifyReview(trx, {
    workspaceId: view.workspaceId,
    kind: 'review_link.commented',
    dedupeKey: `review_link.commented:${reviewer.reviewerId}:${input.postId}:${Math.floor(ctx.now.epochMilliseconds / NOTICE_WINDOW_MS)}`,
    postId: input.postId,
    linkCreatorId: link.created_by,
    requestId: null,
  });
  return comment;
}

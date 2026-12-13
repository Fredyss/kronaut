import type { TenantDb } from '@kronaut/db';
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

export interface ReviewerComment {
  readonly postId: string;
  readonly body: string;
  readonly parentId?: string;
}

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
  const link = await linkFacts(trx, reviewer, false);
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
    dedupeKey: `review_link.commented:${comment.id}`,
    postId: input.postId,
    linkCreatorId: link.created_by,
    requestId: null,
  });
  return comment;
}

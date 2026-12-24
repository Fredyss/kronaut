import { defineRoute } from '@kronaut/contract';
import type { Database } from '@kronaut/db';
import * as z from 'zod';
import { cursorPageFields } from '../../../base/http/cursor-page.ts';
import { HttpError } from '../../../base/http/errors.ts';
import { unprocessable } from '../../../base/http/issues.ts';
import { pathId } from '../../../base/http/params.ts';
import { type BoundRoute, bindRoute } from '../../../base/http/request.ts';
import type { ProviderRegistry } from '../../../base/providers/providers.ts';
import { REVIEW_COOKIE } from '../../../identity/auth/review-session.ts';
import {
  COMMENTS_MAX,
  CommentPageSchema,
  CommentSchema,
  commentPage,
  NewCommentSchema,
} from '../../../records/comments/comments.ts';
import type { AssetPreviews } from '../../media/preview.ts';
import { checkCode, issueCode, lockedError, recordCodeMail } from './code.ts';
import { commentAsReviewer, reviewerComments } from './comments.ts';
import { ReviewPostSchema, reviewPosts } from './content.ts';
import { REVIEW_MEDIA_TTL_SECONDS } from './content-media.ts';
import { decideAsReviewer } from './decide.ts';
import { codeMessage, type ReviewMailDeps, sendReviewMail } from './mail.ts';
import { actingReviewer, openLink } from './session.ts';
import { ReviewSessionSchema, readReviewSession } from './status.ts';

const RULES =
  'For the invitee of a review link only, through the cookie that opening the link sets (ADR-0090). A write must come from this origin.';

const openRoute = defineRoute({
  id: 'review.open',
  method: 'POST',
  path: '/v1/review/open',
  auth: 'public',
  action: null,
  body: z.strictObject({ token: z.string().max(128) }),
  response: z.undefined(),
  status: 204,
  summary: 'Open a review link',
  description:
    "Exchanges a review link's token for the reviewer cookie `__Host-kronaut_review`, which lasts at most 7 days and never past the link's end. A revoked, expired or unknown token is 401. Opening again starts a new session; a session's code verification does not carry over.",
  tags: ['review'],
});

const sessionRoute = defineRoute({
  id: 'review.session',
  method: 'GET',
  path: '/v1/review/session',
  auth: 'reviewer',
  action: 'posts:read',
  response: ReviewSessionSchema,
  summary: 'The review link this cookie opened',
  description: `What the link allows, when it ends, and until when this session may decide. \`postIds\` leaves out deleted posts. ${RULES}`,
  tags: ['review'],
});

const codeRoute = defineRoute({
  id: 'review.code',
  method: 'POST',
  path: '/v1/review/code',
  auth: 'reviewer',
  action: 'posts:read',
  response: z.undefined(),
  status: 204,
  idempotency: false,
  summary: 'Email a code to decide',
  description: `Emails a 6-digit code to the invitee; it works for 10 minutes and replaces any earlier one. A comment-only link is 403 not_approver, a locked link 403 locked, a second request within a minute 429, and a failed send 503; a code whose mail failed is dropped and does not hold up the next request. ${RULES}`,
  tags: ['review'],
});

const verifyRoute = defineRoute({
  id: 'review.verify',
  method: 'POST',
  path: '/v1/review/code/verify',
  auth: 'reviewer',
  action: 'posts:read',
  body: z.strictObject({ code: z.string().regex(/^\d{6}$/) }),
  response: z.undefined(),
  status: 204,
  idempotency: false,
  summary: 'Verify the code',
  description: `A correct code lets this session decide for 12 hours. A wrong code is 422 invalid at body.code; the fifth wrong code in a row locks the link for deciding (403 locked) and ends every session's verification. With no live code for this session (none asked for, expired, used, or asked for on another device) it is 422 no_code, which never counts towards the lock. ${RULES}`,
  tags: ['review'],
});

const decideRoute = defineRoute({
  id: 'review.decide',
  method: 'POST',
  path: '/v1/review/approval-requests/:requestId/decisions',
  auth: 'reviewer',
  action: 'approvals:decide',
  params: z.object({ requestId: z.string() }),
  body: z.strictObject({ decision: z.enum(['approve', 'reject', 'request_changes']) }),
  response: z.object({ state: z.string() }),
  idempotency: false,
  summary: 'Decide an approval request as a reviewer',
  description: `Needs a deciding link, a code verified in the last 12 hours, and the request's post in the link's set; a request on any other post is 404, as is an unknown one. Each decision checks again that the link is live, its creator may still approve every destination, the policy allows reviewer approvals now and when the request was made, and the invitee is not a member (403 with the reason at authorization). An approval counts as the link creator's vote; it can't approve a request that holds a destination needing a person's consent (403 consent_required). One address decides a request once (409). ${RULES}`,
  tags: ['review'],
});

const postsRoute = defineRoute({
  id: 'review.posts',
  method: 'GET',
  path: '/v1/review/posts',
  auth: 'reviewer',
  action: 'posts:read',
  response: z.object({ items: z.array(ReviewPostSchema) }),
  summary: "The posts of this cookie's review link",
  description: `Every post in the link's set as it stands now, deleted ones left out, by scheduled wall time: for each destination the channel's name and network, the text, with the channel's signature once it is frozen for an approval or a schedule, the media and the first comment, and the post's open approval request. Media preview URLs work for ${REVIEW_MEDIA_TTL_SECONDS / 60} minutes; read the posts again for fresh ones. A video carries its poster as previewUrl and the file as playUrl, while its original is kept. ${RULES}`,
  tags: ['review'],
});

const COMMENTS_PATH = '/v1/review/posts/:postId/comments';

const commentsRoute = defineRoute({
  id: 'review.comments',
  method: 'GET',
  path: COMMENTS_PATH,
  auth: 'reviewer',
  action: 'comments:read',
  params: z.object({ postId: z.string() }),
  query: z.object(cursorPageFields(COMMENTS_MAX)),
  response: CommentPageSchema,
  summary: "List a post's comments as a reviewer",
  description: `Oldest first; limit 1–${COMMENTS_MAX}, default ${COMMENTS_MAX}; pass nextCursor as cursor for the next page. The members' and keys' comments and this link's own, never another link's. A post outside the link's set is 403 not_in_review_set. ${RULES}`,
  tags: ['review'],
});

const commentRoute = defineRoute({
  id: 'review.comment',
  method: 'POST',
  path: COMMENTS_PATH,
  auth: 'reviewer',
  action: 'comments:write',
  params: z.object({ postId: z.string() }),
  body: NewCommentSchema,
  response: CommentSchema,
  status: 201,
  idempotency: false,
  summary: 'Comment on a post as a reviewer',
  description: `Needs a link that allows comments (403 not_commenter). The comment shows the invitee's name and whether this session had verified the code. At most 30 comments an hour per link (429). The requester of the post's open approval request and the link's creator are notified of each comment. ${RULES}`,
  tags: ['review'],
});

export interface ReviewerRouteDeps extends ReviewMailDeps {
  readonly db: Database;
  readonly reviewKey: Uint8Array;
  readonly providers: ProviderRegistry;
  readonly previews: AssetPreviews;
}

export function reviewerRoutes(deps: ReviewerRouteDeps): BoundRoute[] {
  const key = deps.reviewKey;
  return [
    bindRoute(
      openRoute,
      async ({ body }, ctx) => {
        const opened = await openLink(deps.db, key, body.token, ctx.requestId);
        ctx.setCookie(REVIEW_COOKIE, opened.token, { maxAgeSeconds: opened.maxAgeSeconds });
        return { status: 204, body: undefined };
      },
      { sameHost: true },
    ),
    bindRoute(sessionRoute, async (_input, ctx) => {
      ctx.readScope('posts:read', actingReviewer(ctx).workspaceId).entryGate();
      return { body: await ctx.tenant((trx) => readReviewSession(trx, ctx, key)) };
    }),
    bindRoute(codeRoute, async (_input, ctx) => {
      ctx.readScope('posts:read', actingReviewer(ctx).workspaceId).entryGate();
      const issued = await ctx.tenant((trx) => issueCode(trx, ctx, key));
      const message = codeMessage(issued.addressed, issued.code);
      const sent = await sendReviewMail(deps, message, ctx.logger);
      await ctx.tenant((trx) => recordCodeMail(trx, ctx, key, { issued, sent }));
      if (!sent) {
        throw new HttpError('unavailable', 'The code could not be sent. Try again later.');
      }
      return { status: 204, body: undefined };
    }),
    bindRoute(verifyRoute, async ({ body }, ctx) => {
      ctx.readScope('posts:read', actingReviewer(ctx).workspaceId).entryGate();
      const checked = await ctx.tenant((trx) => checkCode(trx, ctx, key, body.code));
      if (checked === 'locked') throw lockedError();
      if (checked === 'wrong') throw unprocessable([{ path: 'body.code', code: 'invalid' }]);
      if (checked === 'no_code') throw unprocessable([{ path: 'body.code', code: 'no_code' }]);
      return { status: 204, body: undefined };
    }),
    bindRoute(postsRoute, async (_input, ctx) => {
      ctx.readScope('posts:read', actingReviewer(ctx).workspaceId).entryGate();
      const items = await ctx.tenant((trx) => reviewPosts(trx, ctx, deps));
      return { body: { items } };
    }),
    bindRoute(commentsRoute, async ({ params, query }, ctx) => {
      const postId = pathId('post', params.postId);
      const page = commentPage(query);
      return { body: await ctx.tenant((trx) => reviewerComments(trx, ctx, postId, page)) };
    }),
    bindRoute(commentRoute, async ({ params, body }, ctx) => {
      const input = {
        postId: pathId('post', params.postId),
        body: body.body,
        ...(body.parentId === undefined ? {} : { parentId: body.parentId }),
      };
      const created = await ctx.tenant((trx) => commentAsReviewer(trx, ctx, key, input));
      return { status: 201, body: created };
    }),
    bindRoute(decideRoute, async ({ params, body }, ctx) => {
      const requestId = pathId('approvalRequest', params.requestId);
      const state = await ctx.tenant((trx) =>
        decideAsReviewer(trx, ctx, deps, { requestId, decision: body.decision }),
      );
      return { body: { state } };
    }),
  ];
}

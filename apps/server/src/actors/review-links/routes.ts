import { defineRoute } from '@kronaut/contract';
import { decodePublicId, roleAllows } from '@kronaut/core';
import { Temporal } from 'temporal-polyfill';
import * as z from 'zod';
import { EMAIL_MAX_LENGTH } from '../../base/config/email-address.ts';
import { cursorAfter, cursorPageFields } from '../../base/http/cursor-page.ts';
import { HttpError } from '../../base/http/errors.ts';
import { unprocessable } from '../../base/http/issues.ts';
import { pathId } from '../../base/http/params.ts';
import { type BoundRoute, bindRoute, type RequestContext } from '../../base/http/request.ts';
import { isErasedAddress } from '../../infrastructure/review-link/erased.ts';
import { makeLink } from './make.ts';
import { inviteMessage, type ReviewMailDeps, sendReviewMail } from './reviewer/mail.ts';
import { revokeLink } from './revoke.ts';
import {
  LINK_MAX_DAYS,
  LINK_POSTS_MAX,
  LIST_MAX,
  listLinks,
  ReviewLinkPageSchema,
  ReviewLinkSchema,
  readLink,
} from './store.ts';

const PATH = '/v1/workspaces/:workspaceId/review-links';
const NAME_MAX = 200;

const RULES =
  'Session only: no API key, MCP tool or agent can list, make or revoke a review link (ADR-0090).';

const listRoute = defineRoute({
  id: 'review_links.list',
  method: 'GET',
  path: PATH,
  auth: 'session',
  action: 'posts:read',
  params: z.object({ workspaceId: z.string() }),
  query: z.object({ post: z.string().optional(), ...cursorPageFields(LIST_MAX) }),
  response: ReviewLinkPageSchema,
  summary: 'List review links',
  description: `Newest first, revoked, expired and erased ones included. \`limit\` is at most ${LIST_MAX}, the default; pass \`nextCursor\` as \`cursor\` for the next page. Filter by post. Members who may make links see them; a member limited to some channels sees the links they made and those whose posts they all reach. \`postIds\` leaves out deleted posts and posts you don't reach. The token is never listed. ${RULES}`,
  tags: ['review-links'],
});

const createRoute = defineRoute({
  id: 'review_links.create',
  method: 'POST',
  path: PATH,
  auth: 'session',
  action: 'review_links:create',
  params: z.object({ workspaceId: z.string() }),
  body: z.strictObject({
    postIds: z.array(z.string()).min(1).max(LINK_POSTS_MAX),
    inviteeEmail: z
      .string()
      .trim()
      .max(EMAIL_MAX_LENGTH)
      .pipe(z.email())
      .refine((email) => !isErasedAddress(email)),
    inviteeName: z.string().trim().min(1).max(NAME_MAX).optional(),
    canComment: z.boolean().default(true),
    canDecide: z.boolean().default(false),
    language: z.enum(['en', 'sk', 'cs']).optional(),
    expiresAt: z.iso.datetime({ offset: true }),
  }),
  response: ReviewLinkSchema.extend({ token: z.string(), invited: z.boolean() }),
  status: 201,
  idempotency: false,
  summary: 'Make a review link',
  description: `Lets one person outside the workspace read a fixed set of posts and, with \`canComment\`, comment on them. The response is the only place the token \`kro_rvw_…\` appears; the server keeps only its HMAC, so the request is never replayed and a retry makes a second link. When mail works, the link is also emailed to the invitee in the link's language; \`invited\` says whether that email went out. The set never grows. Every post must exist (422 not_found on body.postIds) and have a destination (422 no_destinations), and you must reach all of it. While the link is neither revoked nor expired, editing its posts to remove every destination is refused (422 in_review_link on body.destinations). \`canDecide\` also lets the invitee decide approval requests on those posts: it needs the right to approve on all of it and a recent sign-in, like an approval, and working mail for the invitee's code (422 mail_unavailable). The invitee's address must not belong to a member (422 is_member). \`expiresAt\` lies ahead (422 in_past), at most ${LINK_MAX_DAYS} days away (422 too_long). ${RULES}`,
  tags: ['review-links'],
});

const revokeRoute = defineRoute({
  id: 'review_links.revoke',
  method: 'POST',
  path: `${PATH}/:reviewLinkId/revoke`,
  auth: 'session',
  action: 'posts:read',
  params: z.object({ workspaceId: z.string(), reviewLinkId: z.string() }),
  response: z.undefined(),
  status: 204,
  idempotency: true,
  summary: 'Revoke a review link',
  description: `The link stops working at once: its reviewer sessions end, it can't decide again, and its approvals on open requests stop counting. Its creator may revoke it, as may anyone who may make a link on all of its posts. Revoking a revoked link changes nothing. ${RULES}`,
  tags: ['review-links'],
});

function requireLinkMaker(ctx: RequestContext): void {
  const { principal } = ctx;
  if (principal?.kind !== 'user' || !roleAllows(principal.role, 'review_links:create')) {
    throw new HttpError('forbidden', 'You may not see review links.');
  }
}

function bodyPostIds(values: readonly string[]): string[] {
  const ids = values.map((value) => decodePublicId('post', value));
  if (ids.some((id) => id === null))
    throw unprocessable([{ path: 'body.postIds', code: 'not_found' }]);
  return [...new Set(ids.filter((id) => id !== null))];
}

export interface ReviewLinkRouteDeps extends ReviewMailDeps {
  readonly reviewKey: Uint8Array;
}

export function reviewLinkRoutes(deps: ReviewLinkRouteDeps): BoundRoute[] {
  return [
    bindRoute(listRoute, async ({ params, query }, ctx) => {
      const workspaceId = pathId('workspace', params.workspaceId);
      requireLinkMaker(ctx);
      const scope = ctx.readScope('posts:read', workspaceId).filter();
      const after = cursorAfter('reviewLink', query.cursor);
      const postId =
        query.post === undefined
          ? undefined
          : (decodePublicId('post', query.post) ?? '00000000-0000-0000-0000-000000000000');
      const page = await ctx.tenant((trx) =>
        listLinks(
          trx,
          {
            workspaceId,
            scope,
            ...(ctx.session === null ? {} : { creatorId: ctx.session.userId }),
            ...(postId === undefined ? {} : { postId }),
          },
          { after, limit: query.limit ?? LIST_MAX },
          ctx.now,
        ),
      );
      return { body: page };
    }),
    bindRoute(createRoute, async ({ params, body }, ctx) => {
      const workspaceId = pathId('workspace', params.workspaceId);
      const input = {
        workspaceId,
        postIds: bodyPostIds(body.postIds),
        inviteeEmail: body.inviteeEmail,
        inviteeName: body.inviteeName?.normalize('NFC'),
        canComment: body.canComment,
        canDecide: body.canDecide,
        language: body.language,
        expiresAt: Temporal.Instant.from(body.expiresAt),
      };
      const made = await ctx.tenant(async (trx) => {
        const mailEnabled = deps.mailer !== null;
        const { id, token, invite } = await makeLink(trx, ctx, input, { ...deps, mailEnabled });
        const link = await readLink(trx, workspaceId, id, ctx.now);
        return link === undefined ? undefined : { link: { ...link, token }, invite };
      });
      if (made === undefined) throw new HttpError('internal', 'The review link vanished.');
      const { link, invite } = made;
      const invited =
        invite !== null &&
        (await sendReviewMail(
          deps,
          inviteMessage(invite, link.token, deps.publicBaseUrl),
          ctx.logger,
        ));
      return { status: 201, body: { ...link, invited } };
    }),
    bindRoute(revokeRoute, async ({ params }, ctx) => {
      const workspaceId = pathId('workspace', params.workspaceId);
      const id = pathId('reviewLink', params.reviewLinkId);
      await ctx.tenant((trx) => revokeLink(trx, ctx, workspaceId, id));
      return { status: 204, body: undefined };
    }),
  ];
}

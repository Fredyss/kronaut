import { defineRoute } from '@kronaut/contract';
import * as z from 'zod';
import { pathId } from '../../base/http/params.ts';
import { requireRecentReauth } from '../../base/http/recent-reauth.ts';
import { type BoundRoute, bindRoute } from '../../base/http/request.ts';
import { requireSession } from '../../identity/auth/events.ts';
import type { DeletionLog } from '../../infrastructure/deletion-log/log.ts';
import { eraseReviewer, previewReviewerErasure, ReviewerErasureSchema } from './erase.ts';

const PATH = '/v1/workspaces/:workspaceId/review-links/:reviewLinkId/erase-reviewer';
const params = z.object({ workspaceId: z.string(), reviewLinkId: z.string() });
const RULES = 'Owners and admins only, session only: no API key, MCP tool or agent can (ADR-0107).';

const previewRoute = defineRoute({
  id: 'review_links.erase_preview',
  method: 'GET',
  path: PATH,
  auth: 'session',
  action: 'settings:write',
  params,
  response: ReviewerErasureSchema,
  summary: 'See what erasing a reviewer would do',
  description: `\`reviewLinkIds\` names every review link of the workspace to the same address. \`scheduledPosts\` counts the posts that are still going out on an approval this reviewer gave, and \`posts\` lists the next 50 of them: erasing the reviewer doesn't stop them. Empty for a reviewer who is erased already. ${RULES}`,
  tags: ['review-links'],
});

const eraseRoute = defineRoute({
  id: 'review_links.erase_reviewer',
  method: 'POST',
  path: PATH,
  auth: 'session',
  action: 'settings:write',
  params,
  response: z.undefined(),
  status: 204,
  idempotency: false,
  summary: 'Erase a reviewer',
  description: `Revokes every review link of the workspace to the same address, then removes the address and the name from the links, comments and decisions for good. Approvals on open requests stop counting; a finished approval stands, without saying who gave it. Text that people typed isn't searched. Repeating it changes nothing. Needs a password confirmed within the last 10 minutes (403 reauth_required). ${RULES}`,
  tags: ['review-links'],
});

export function reviewerErasureRoutes(log: DeletionLog): BoundRoute[] {
  return [
    bindRoute(previewRoute, async ({ params: { workspaceId, reviewLinkId } }, ctx) => {
      const link = {
        workspaceId: pathId('workspace', workspaceId),
        id: pathId('reviewLink', reviewLinkId),
      };
      ctx.authorize('settings:write', { workspaceId: link.workspaceId });
      return { body: await ctx.tenant((trx) => previewReviewerErasure(trx, link)) };
    }),
    bindRoute(eraseRoute, async ({ params: { workspaceId, reviewLinkId } }, ctx) => {
      const link = {
        workspaceId: pathId('workspace', workspaceId),
        id: pathId('reviewLink', reviewLinkId),
      };
      ctx.authorize('settings:write', { workspaceId: link.workspaceId });
      requireRecentReauth(ctx);
      const { userId } = requireSession(ctx);
      await log.logged((record) =>
        ctx.tenant((trx) => eraseReviewer(trx, link, { by: ctx, userId, record })),
      );
      return { status: 204, body: undefined };
    }),
  ];
}

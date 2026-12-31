import { defineRoute } from '@kronaut/contract';
import { decodePublicId } from '@kronaut/core';
import * as z from 'zod';
import { brandFilter } from '../../access/post-access/reads.ts';
import { cursorPageFields } from '../../base/http/cursor-page.ts';
import { pathId } from '../../base/http/params.ts';
import { type BoundRoute, bindRoute } from '../../base/http/request.ts';
import type { ProviderRegistry } from '../../base/providers/providers.ts';
import type { MediaPreviews } from '../../flow/posts/deps.ts';
import { removeComment, setDone } from './change.ts';
import { CHECK_MINUTES, checkNow } from './check.ts';
import { decodePlace } from './cursor.ts';
import { AudiencePageSchema, AudienceSummarySchema, COMMENT_STATES } from './dto.ts';
import { type AudienceFilter, listAudience } from './list.ts';
import { audienceSummary } from './summary.ts';

const PATH = '/v1/workspaces/:workspaceId/audience-comments';
const PAGE_MAX = 50;

const WorkspaceParams = z.object({ workspaceId: z.string() });
const CommentParams = z.object({ workspaceId: z.string(), commentId: z.string() });

const listRoute = defineRoute({
  id: 'audience.list',
  method: 'GET',
  path: PATH,
  auth: 'session',
  action: 'audience:read',
  params: WorkspaceParams,
  query: z.object({
    ...cursorPageFields(PAGE_MAX),
    state: z.enum(COMMENT_STATES).optional(),
    channel: z.string().optional(),
    post: z.string().optional(),
    brand: z.string().optional(),
  }),
  response: AudiencePageSchema,
  summary: 'List audience comments',
  description: `What people wrote on the networks under the workspace's live posts, on the channels the caller can see: new ones first, then the newest (limit 1–${PAGE_MAX}, default ${PAGE_MAX}; pass nextCursor as cursor for the next page). A comment is \`answered\` once the channel wrote under it on the network, else \`done\` when a member marked it so, else \`new\`. The texts are as their writers left them: plain text from outside. With post, \`posts\` holds everywhere that post is live on a network whose comments Kronaut reads, also without a comment. An unknown channel, post or brand gives an empty list. People only, never an API key.`,
  tags: ['audience'],
});

const summaryRoute = defineRoute({
  id: 'audience.summary',
  method: 'GET',
  path: `${PATH}/summary`,
  auth: 'session',
  action: 'audience:read',
  params: WorkspaceParams,
  response: AudienceSummarySchema,
  summary: 'Count new audience comments',
  description:
    'How many are new, and when each channel was last read. A channel with `reconnect` lacks the permission or its connection ended.',
  tags: ['audience'],
});

const doneRoute = defineRoute({
  id: 'audience.set_done',
  method: 'PUT',
  path: `${PATH}/:commentId/done`,
  auth: 'session',
  action: 'answers:draft',
  params: CommentParams,
  body: z.strictObject({ version: z.number().int().positive(), done: z.boolean() }),
  response: z.object({ id: z.string(), version: z.number().int(), done: z.boolean() }),
  summary: 'Mark an audience comment as done, or take that back',
  description:
    'For a comment that needs no answer. `version` is the one the page showed; when the writer changed the text since, 409 version_conflict. Nothing changes on the network.',
  tags: ['audience'],
});

const removeRoute = defineRoute({
  id: 'audience.remove',
  method: 'DELETE',
  path: `${PATH}/:commentId`,
  auth: 'session',
  action: 'audience:remove',
  params: CommentParams,
  response: z.undefined(),
  status: 204,
  summary: 'Remove an audience comment from Kronaut',
  description:
    'Its text and author leave Kronaut at once and never come back. It stays on the network. Owners, admins and editors.',
  tags: ['audience'],
});

const checkRoute = defineRoute({
  id: 'audience.check',
  method: 'POST',
  path: `${PATH}/check`,
  auth: 'session',
  action: 'audience:read',
  params: WorkspaceParams,
  body: z.strictObject({ channelId: z.string().optional() }),
  response: z.object({
    channelIds: z.array(z.string()),
    reconnectIds: z
      .array(z.string())
      .describe(
        'Channels with live posts that have to be connected again before they can be read.',
      ),
  }),
  status: 202,
  summary: 'Read the comments now',
  description: `Asks the networks again for one channel, or for every channel the caller can see, and answers which ones. At most once in ${CHECK_MINUTES} minutes per channel (429 rate_limited when none is due). lastReadAt in audience.summary moves once a channel was read.`,
  tags: ['audience'],
});

interface AudienceRouteDeps {
  readonly providers: ProviderRegistry;
  readonly previews: MediaPreviews;
}

type ListQuery = z.output<typeof listRoute.query>;

function filterOf({ state, channel, post, brand }: ListQuery): AudienceFilter | 'unknown' {
  const accountId = channel === undefined ? undefined : decodePublicId('socialAccount', channel);
  const postId = post === undefined ? undefined : decodePublicId('post', post);
  const onBrand = brandFilter(brand);
  if (accountId === null || postId === null || onBrand === 'unknown') return 'unknown';
  return { state, accountId, postId, brand: onBrand };
}

function readRoutes({ providers, previews }: AudienceRouteDeps): BoundRoute[] {
  return [
    bindRoute(listRoute, async ({ params, query }, ctx) => {
      const workspaceId = pathId('workspace', params.workspaceId);
      const scope = ctx.readScope('audience:read', workspaceId).filter();
      const filter = filterOf(query);
      if (filter === 'unknown') return { body: { items: [], posts: [], nextCursor: null } };
      const { cursor, limit = PAGE_MAX } = query;
      const page = { after: cursor === undefined ? null : decodePlace(cursor), limit };
      const viewer = { workspaceId, scope, previews, providers, now: ctx.now };
      return { body: await ctx.tenant((trx) => listAudience(trx, viewer, filter, page)) };
    }),
    bindRoute(summaryRoute, async ({ params }, ctx) => {
      const workspaceId = pathId('workspace', params.workspaceId);
      const scope = ctx.readScope('audience:read', workspaceId).filter();
      const asker = { workspaceId, scope, now: ctx.now };
      return { body: await ctx.tenant((trx) => audienceSummary(trx, providers, asker)) };
    }),
    bindRoute(checkRoute, async ({ params, body }, ctx) => {
      const workspaceId = pathId('workspace', params.workspaceId);
      const scope = ctx.readScope('audience:read', workspaceId).filter();
      const accountId =
        body.channelId === undefined ? undefined : pathId('socialAccount', body.channelId);
      const asker = { workspaceId, scope, now: ctx.now };
      const queued = await ctx.tenant((trx) => checkNow(trx, providers, asker, accountId));
      return { status: 202, body: queued };
    }),
  ];
}

export function audienceRoutes(deps: AudienceRouteDeps): BoundRoute[] {
  return [
    ...readRoutes(deps),
    bindRoute(doneRoute, async ({ params, body }, ctx) => {
      const workspaceId = pathId('workspace', params.workspaceId);
      const commentId = pathId('audienceComment', params.commentId);
      const set = await ctx.tenant((trx) => setDone(trx, ctx, { workspaceId, commentId }, body));
      return { body: { id: params.commentId, ...set } };
    }),
    bindRoute(removeRoute, async ({ params }, ctx) => {
      const workspaceId = pathId('workspace', params.workspaceId);
      const commentId = pathId('audienceComment', params.commentId);
      await ctx.tenant((trx) => removeComment(trx, ctx, { workspaceId, commentId }));
      return { body: undefined };
    }),
  ];
}

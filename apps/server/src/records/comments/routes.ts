import { defineRoute } from '@kronaut/contract';
import * as z from 'zod';
import { postResource } from '../../access/post-access/units.ts';
import { PostParams, pathId } from '../../base/http/params.ts';
import { type BoundRoute, bindRoute } from '../../base/http/request.ts';
import { COMMENTS_MAX, CommentSchema, listComments, NewCommentSchema } from './comments.ts';
import { memberAuthor, writeComment } from './write.ts';

const PATH = '/v1/workspaces/:workspaceId/posts/:postId/comments';

const AUTHORS =
  "`author.kind` says who wrote it: a member, an API key, or the invitee of a review link (`reviewer`, with the name the link was made for and never the address). `verified` says whether a reviewer's session had checked the emailed code; it is null for everyone else.";

const listRoute = defineRoute({
  id: 'comments.list',
  method: 'GET',
  path: PATH,
  auth: ['session', 'grant'],
  action: 'comments:read',
  params: PostParams,
  response: z.object({ items: z.array(CommentSchema) }),
  summary: "List a post's comments",
  description: `Oldest first, at most ${COMMENTS_MAX}. ${AUTHORS}`,
  tags: ['comments'],
});

const createRoute = defineRoute({
  id: 'comments.create',
  method: 'POST',
  path: PATH,
  auth: ['session', 'grant'],
  action: 'comments:write',
  params: PostParams,
  body: NewCommentSchema,
  response: CommentSchema,
  status: 201,
  summary: 'Comment on a post',
  description:
    "Plain text. `parentId` answers another comment on the same post (422 not_found otherwise). The comment records the post's version it was written against.",
  tags: ['comments'],
});

export function commentRoutes(): BoundRoute[] {
  return [
    bindRoute(listRoute, async ({ params }, ctx) => {
      const workspaceId = pathId('workspace', params.workspaceId);
      const postId = pathId('post', params.postId);
      const items = await ctx.tenant(async (trx) => {
        ctx.authorize('comments:read', await postResource(trx, workspaceId, postId));
        return await listComments(trx, { workspaceId, postId });
      });
      return { body: { items } };
    }),
    bindRoute(createRoute, async ({ params, body }, ctx) => {
      const workspaceId = pathId('workspace', params.workspaceId);
      const postId = pathId('post', params.postId);
      const created = await ctx.tenant(async (trx) => {
        ctx.authorize('comments:write', await postResource(trx, workspaceId, postId));
        return await writeComment(trx, ctx, {
          view: { workspaceId, postId },
          author: memberAuthor(ctx),
          body: body.body,
          ...(body.parentId === undefined ? {} : { parentId: body.parentId }),
        });
      });
      return { status: 201, body: created };
    }),
  ];
}

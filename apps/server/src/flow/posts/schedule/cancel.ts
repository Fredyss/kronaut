import { defineRoute } from '@kronaut/contract';
import { canTransition, DESTINATION_STATES } from '@kronaut/core';
import * as z from 'zod';
import {
  bumpPost,
  checkVersion,
  lockCurrent,
  lockDestinations,
} from '../../../access/post-access/locks.ts';
import { postUnits } from '../../../access/post-access/units.ts';
import { HttpError } from '../../../base/http/errors.ts';
import { ExpectedVersion, PostParams, pathId } from '../../../base/http/params.ts';
import { type BoundRoute, bindRoute } from '../../../base/http/request.ts';
import { cancelLocked, IN_FLIGHT, requestStop } from '../../../steps/publish/cancel.ts';
import { onlyPersonCancels } from '../../../steps/publish/maybe-live.ts';
import { PostSchema, readPost } from '../read/dto.ts';

// unconfirmed may already be live, and a canceled row with no standing binding can go back to draft
// without a duplicate check.
export const CANCELABLE: ReadonlySet<string> = new Set(
  DESTINATION_STATES.filter(
    (state) =>
      state !== 'publishing' && state !== 'unconfirmed' && canTransition(state, 'canceled'),
  ),
);

const postCancelRoute = defineRoute({
  id: 'posts.cancel',
  method: 'POST',
  path: '/v1/workspaces/:workspaceId/posts/:postId/cancel',
  auth: ['session', 'grant'],
  action: 'posts:cancel',
  params: PostParams,
  body: z.object({ expectedVersion: ExpectedVersion }),
  response: PostSchema,
  idempotency: true,
  summary: 'Cancel a post',
  description:
    'Cancels every destination that has not published; one that is publishing or being verified stops after its current step. An unconfirmed one stays as it is, and so does, for an API key, one that destinations.cancel would refuse it.',
  tags: ['posts'],
});

export function cancelRoutes(): BoundRoute[] {
  return [
    bindRoute(postCancelRoute, async ({ params, body }, ctx) => {
      const workspaceId = pathId('workspace', params.workspaceId);
      const postId = pathId('post', params.postId);
      const post = await ctx.tenant(async (trx) => {
        const locked = await lockCurrent(trx, workspaceId, postId);
        const units = await postUnits(trx, workspaceId, locked);
        ctx.authorize('posts:cancel', { workspaceId, postId, units });
        checkVersion(locked, body.expectedVersion);
        const rows = await lockDestinations(trx, workspaceId, postId);
        const held = await onlyPersonCancels(trx, workspaceId, ctx.principal, rows);
        const canceled = rows.filter((row) => CANCELABLE.has(row.state) && !held.has(row.id));
        const stopping = rows.filter(
          (row) =>
            IN_FLIGHT.has(row.state) && row.cancel_requested_at === null && !held.has(row.id),
        );
        if (canceled.length === 0 && stopping.length === 0) {
          throw new HttpError('conflict', 'The post has nothing left to cancel.');
        }
        await bumpPost(trx, workspaceId, postId);
        await requestStop(trx, ctx, { workspaceId, postId }, stopping);
        if (canceled.length === 0) return await readPost(trx, workspaceId, postId, ctx.principal);

        await cancelLocked(
          trx,
          ctx,
          { workspaceId, postId },
          canceled.map((row) => ({ row, reason: 'user_canceled' })),
        );
        return await readPost(trx, workspaceId, postId, ctx.principal);
      });
      return { body: post };
    }),
  ];
}

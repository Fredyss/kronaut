import { defineRoute } from '@kronaut/contract';
import { bumpPost, lockDestinations } from '../../access/post-access/locks.ts';
import { HttpError } from '../../base/http/errors.ts';
import { pathId } from '../../base/http/params.ts';
import { type BoundRoute, bindRoute } from '../../base/http/request.ts';
import { PostSchema, readPost } from '../../flow/posts/read/dto.ts';
import { endVideoCover, lockCover } from '../../records/video-covers/covers.ts';
import { auditResolution, DestinationParams, lockTarget } from './locked.ts';

const stopCoverRoute = defineRoute({
  id: 'destinations.stop_cover',
  method: 'POST',
  path: '/v1/workspaces/:workspaceId/posts/:postId/destinations/:destinationId/stop-cover',
  // A person stops it because they set a picture by hand, which no key or agent can know.
  auth: ['session'],
  action: 'posts:schedule',
  params: DestinationParams,
  response: PostSchema,
  idempotency: true,
  summary: "Stop setting a live video's cover",
  description:
    'For a destination whose coverResult is waiting: Kronaut stops trying to set the cover. A try that is already under way finishes, and its answer counts, so the cover may still be set. 409 conflict when no cover is waiting.',
  tags: ['destinations'],
});

export function stopCoverRoutes(): BoundRoute[] {
  return [
    bindRoute(stopCoverRoute, async ({ params }, ctx) => {
      const post = await ctx.tenant(async (trx) => {
        const target = await lockTarget(trx, params);
        const { workspaceId, postId, units } = target;
        // It sends nothing, so no approval is owed.
        ctx.authorize('posts:schedule', { workspaceId, postId, units }, { approval: 'approved' });
        const destinationId = pathId('destination', params.destinationId);
        const rows = await lockDestinations(trx, workspaceId, postId);
        const row = rows.find(({ id }) => id === destinationId);
        if (row === undefined) throw new HttpError('not_found', 'Destination not found.');
        const key = { workspaceId, destinationId };
        const cover = await lockCover(trx, key);
        if (cover?.state !== 'waiting') {
          throw new HttpError('conflict', 'No cover is waiting to be set.');
        }
        await endVideoCover(trx, key, cover, 'person');
        await bumpPost(trx, workspaceId, postId);
        await auditResolution(trx, ctx, target, {
          action: 'destination.cover_stopped',
          row,
          postVersion: row.frozen_post_version,
        });
        return await readPost(trx, workspaceId, postId, ctx.principal);
      });
      return { body: post };
    }),
  ];
}

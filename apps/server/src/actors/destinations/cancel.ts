import { defineRoute } from '@kronaut/contract';
import type { DestinationState } from '@kronaut/core';
import * as z from 'zod';
import { bumpPost, type LockedDestination } from '../../access/post-access/locks.ts';
import { HttpError } from '../../base/http/errors.ts';
import { ExpectedVersion } from '../../base/http/params.ts';
import { type BoundRoute, bindRoute } from '../../base/http/request.ts';
import { PostSchema, readPost } from '../../flow/posts/read/dto.ts';
import { cancelLocked } from '../../flow/posts/schedule/cancel-locked.ts';
import { onlyPersonCancels } from '../../steps/publish/maybe-live.ts';
import { DestinationParams, fromOf, lockMove, lockTarget, movableTo } from './locked.ts';

const WITH_OPEN_PARTS: ReadonlySet<DestinationState> = new Set(['scheduled', 'retry_wait']);
const CANCELABLE = new Set([...movableTo('canceled'), ...WITH_OPEN_PARTS]);

// As in posts.cancel, an unconfirmed one may already be live, and a canceled row can go back to draft unchecked.
function refuseUncancelable(row: LockedDestination): void {
  if (row.state === 'unconfirmed') {
    throw new HttpError(
      'conflict',
      'An unconfirmed destination may already be live: mark it published or send it again.',
    );
  }
  if (WITH_OPEN_PARTS.has(row.state as DestinationState) && row.published_at === null) {
    throw new HttpError('conflict', 'This destination is not live yet: cancel the post instead.');
  }
}

const destinationCancelRoute = defineRoute({
  id: 'destinations.cancel',
  method: 'POST',
  path: '/v1/workspaces/:workspaceId/posts/:postId/destinations/:destinationId/cancel',
  auth: ['session', 'grant'],
  action: 'posts:cancel',
  params: DestinationParams,
  body: z.object({ expectedVersion: ExpectedVersion }),
  response: PostSchema,
  idempotency: true,
  summary: 'Cancel a destination',
  description:
    'Cancels a failed, blocked or awaiting-manual destination, or the parts a live one still has to send. An unconfirmed one may already be live, so it is refused: mark it published or send it again. For an API key a stopped one that may already be live is 403 forbidden, unless a part of it is confirmed live and no restore holds it.',
  tags: ['destinations'],
});

export function destinationCancelRoutes(): BoundRoute[] {
  return [
    bindRoute(destinationCancelRoute, async ({ params, body }, ctx) => {
      const post = await ctx.tenant(async (trx) => {
        const target = await lockTarget(trx, params);
        const { workspaceId, postId, units } = target;
        ctx.authorize('posts:cancel', { workspaceId, postId, units });
        const { row } = await lockMove(trx, target, {
          destinationId: params.destinationId,
          expectedVersion: body.expectedVersion,
          to: 'canceled',
          from: CANCELABLE,
        });
        refuseUncancelable(row);
        const held = await onlyPersonCancels(trx, workspaceId, ctx.principal, [row]);
        if (held.has(row.id)) {
          throw new HttpError(
            'forbidden',
            'Only a person signed in can cancel a destination that may already be live.',
          );
        }
        await bumpPost(trx, workspaceId, postId);
        const reason = row.state === 'awaiting_manual' ? 'skipped_manual' : 'user_canceled';
        await cancelLocked(trx, ctx, target, [{ row, reason, args: fromOf(row) }]);
        return await readPost(trx, workspaceId, postId, ctx.principal);
      });
      return { body: post };
    }),
  ];
}

import { defineRoute } from '@kronaut/contract';
import type { DestinationState } from '@kronaut/core';
import * as z from 'zod';
import { bumpPost } from '../../access/post-access/locks.ts';
import { HttpError } from '../../base/http/errors.ts';
import { ExpectedVersion } from '../../base/http/params.ts';
import { type BoundRoute, bindRoute } from '../../base/http/request.ts';
import { PostSchema, readPost } from '../../flow/posts/read/dto.ts';
import { cancelLocked, IN_FLIGHT, requestStop } from '../../flow/posts/schedule/cancel-locked.ts';
import { onlyPersonCancels } from '../../steps/publish/maybe-live.ts';
import {
  DestinationParams,
  fromOf,
  lockMove,
  lockTarget,
  type Moving,
  movableTo,
} from './locked.ts';

const TO_SEND: ReadonlySet<string> = new Set<DestinationState>([
  'scheduled',
  'retry_wait',
  'publishing',
  'verifying',
]);
const CANCELABLE = new Set([
  ...movableTo('canceled'),
  ...(TO_SEND as ReadonlySet<DestinationState>),
]);

// As in posts.cancel, an unconfirmed one may already be live, and a canceled row can go back to draft unchecked.
function refuseUncancelable({ row, rows }: Moving): void {
  if (row.state === 'unconfirmed') {
    throw new HttpError(
      'conflict',
      'An unconfirmed destination may already be live: mark it published or send it again.',
    );
  }
  if (TO_SEND.has(row.state) && rows.every((other) => other.published_at === null)) {
    throw new HttpError('conflict', 'This post is not live anywhere yet: cancel the post instead.');
  }
  if (IN_FLIGHT.has(row.state) && row.cancel_requested_at !== null) {
    throw new HttpError('conflict', 'This destination already stops after its current step.');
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
    'Cancels a failed, blocked or awaiting-manual destination, or the parts a live one still has to send. Once the post is live on one channel, it also cancels a destination that is not live yet. One that is publishing or being verified stops after its current step, and the answer still shows its present state. An unconfirmed one may already be live, so it is refused: mark it published or send it again. For an API key a stopped one that may already be live is 403 forbidden, unless a part of it is confirmed live, and so is any that a restore holds, whatever its state.',
  tags: ['destinations'],
});

export function destinationCancelRoutes(): BoundRoute[] {
  return [
    bindRoute(destinationCancelRoute, async ({ params, body }, ctx) => {
      const post = await ctx.tenant(async (trx) => {
        const target = await lockTarget(trx, params);
        const { workspaceId, postId, units } = target;
        ctx.authorize('posts:cancel', { workspaceId, postId, units });
        const moving = await lockMove(trx, target, {
          destinationId: params.destinationId,
          expectedVersion: body.expectedVersion,
          to: 'canceled',
          from: CANCELABLE,
        });
        refuseUncancelable(moving);
        const { row } = moving;
        const held = await onlyPersonCancels(trx, workspaceId, ctx.principal, [row]);
        if (held.has(row.id)) {
          throw new HttpError(
            'forbidden',
            'Only a person signed in can cancel a destination that may already be live.',
          );
        }
        await bumpPost(trx, workspaceId, postId);
        if (IN_FLIGHT.has(row.state)) {
          await requestStop(trx, ctx, { workspaceId, postId }, [row]);
          return await readPost(trx, workspaceId, postId, ctx.principal);
        }
        const reason = row.state === 'awaiting_manual' ? 'skipped_manual' : 'user_canceled';
        await cancelLocked(trx, ctx, target, [{ row, reason, args: fromOf(row) }]);
        return await readPost(trx, workspaceId, postId, ctx.principal);
      });
      return { body: post };
    }),
  ];
}

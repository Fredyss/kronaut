import { randomUUID } from 'node:crypto';
import { defineRoute } from '@kronaut/contract';
import { canTransition, DESTINATION_STATES } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import * as z from 'zod';
import { auditActor, writeDestinationAudit } from '../../../access/audit/write.ts';
import {
  bumpPost,
  checkVersion,
  type LockedDestination,
  lockCurrent,
  lockDestinations,
  type PostRef,
} from '../../../access/post-access/locks.ts';
import { postUnits } from '../../../access/post-access/units.ts';
import { HttpError } from '../../../base/http/errors.ts';
import { ExpectedVersion, PostParams, pathId } from '../../../base/http/params.ts';
import { type BoundRoute, bindRoute, type RequestContext } from '../../../base/http/request.ts';
import { onlyPersonCancels } from '../../../steps/publish/maybe-live.ts';
import { PostSchema, readPost } from '../read/dto.ts';
import { cancelLocked } from './cancel-locked.ts';

// unconfirmed may already be live, and a canceled row with no standing binding can go back to draft
// without a duplicate check.
export const CANCELABLE: ReadonlySet<string> = new Set(
  DESTINATION_STATES.filter(
    (state) =>
      state !== 'publishing' && state !== 'unconfirmed' && canTransition(state, 'canceled'),
  ),
);

const IN_FLIGHT: ReadonlySet<string> = new Set(['publishing', 'verifying']);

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
    'Cancels every destination that has not published; one that is publishing or being verified stops after its current step. An unconfirmed one stays as it is, and so does, for an API key, a stopped one that destinations.cancel would refuse it.',
  tags: ['posts'],
});

async function requestStop(
  trx: TenantDb,
  ctx: RequestContext,
  post: PostRef,
  stopping: readonly LockedDestination[],
): Promise<void> {
  if (stopping.length === 0) return;
  await trx
    .updateTable('post_destinations')
    .set({ cancel_requested_at: sql<Date>`now()` })
    .where('workspace_id', '=', post.workspaceId)
    .where(
      'id',
      'in',
      stopping.map((row) => row.id),
    )
    .execute();
  const actor = await auditActor(trx, post.workspaceId, ctx);
  const correlationId = randomUUID();
  for (const row of stopping) {
    await writeDestinationAudit(trx, {
      ctx,
      actor,
      post,
      row,
      action: 'destination.cancel_requested',
      postVersion: row.frozen_post_version,
      errorCode: null,
      correlationId,
    });
  }
}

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
          (row) => IN_FLIGHT.has(row.state) && row.cancel_requested_at === null,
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

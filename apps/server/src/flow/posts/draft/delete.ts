import { defineRoute } from '@kronaut/contract';
import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import * as z from 'zod';
import { writePostAudit } from '../../../access/audit/write.ts';
import {
  bumpPost,
  type LockedDestination,
  lockCurrent,
  lockDestinations,
} from '../../../access/post-access/locks.ts';
import { postUnits } from '../../../access/post-access/units.ts';
import { HttpError } from '../../../base/http/errors.ts';
import { PostParams, pathId } from '../../../base/http/params.ts';
import { type BoundRoute, bindRoute, type RequestContext } from '../../../base/http/request.ts';
import { empty } from '../../../records/audience/empty.ts';
import { closeRequest } from '../../../steps/approvals/locked.ts';
import { cancelLocked } from '../../../steps/publish/cancel.ts';
import { maybeLive, refuseKeyInDoubt } from '../../../steps/publish/maybe-live.ts';
import { CANCELABLE } from '../schedule/cancel.ts';

const LIVE: ReadonlySet<string> = new Set(['publishing', 'retry_wait', 'verifying']);

// A draft has no job or task to stop, so deleting one needs only posts:draft.
const STOPPED = new Set([...CANCELABLE].filter((state) => state !== 'draft' && !LIVE.has(state)));

// A live post's rest is canceled on purpose, not by the way (ADR-0104).
function isLive(row: LockedDestination): boolean {
  return LIVE.has(row.state) || (row.state === 'scheduled' && row.published_at !== null);
}

const postDeleteRoute = defineRoute({
  id: 'posts.delete',
  method: 'DELETE',
  path: '/v1/workspaces/:workspaceId/posts/:postId',
  auth: ['session', 'grant'],
  action: 'posts:draft',
  params: PostParams,
  response: z.undefined(),
  status: 204,
  idempotency: true,
  summary: 'Delete a post',
  description:
    'Every destination that can still be canceled (scheduled, awaiting manual publishing, blocked, failed) is canceled, which also needs posts:cancel, and an open approval request is voided. A deleted post cannot be brought back, and its data is erased for good after 30 days. The comments people wrote under it on the network leave Kronaut at once. Published content stays on the network. 409 destination_live while a destination is publishing, retrying or being verified, or is live with parts still scheduled: cancel those first. For an API key it is 403 forbidden while a destination may already be live.',
  tags: ['posts'],
});

// A deleted post leaves the needs-action inbox, so nobody would settle the destination. One that a person marked
// published is settled.
async function refuseKeyWhileInDoubt(
  trx: TenantDb,
  ctx: RequestContext,
  workspaceId: string,
  rows: readonly LockedDestination[],
): Promise<void> {
  if (ctx.principal?.kind === 'user') return;
  const open = rows.filter((row) => STOPPED.has(row.state) || row.state === 'unconfirmed');
  if ((await maybeLive(trx, workspaceId, open)).size > 0) {
    throw new HttpError(
      'forbidden',
      'Only a person signed in can delete a post that may already be live.',
    );
  }
  const takenBack = rows.filter((row) => row.state === 'draft' || row.state === 'canceled');
  await refuseKeyInDoubt(trx, workspaceId, ctx.principal, takenBack);
}

export function deleteRoutes(): BoundRoute[] {
  return [
    bindRoute(postDeleteRoute, async ({ params }, ctx) => {
      const workspaceId = pathId('workspace', params.workspaceId);
      const postId = pathId('post', params.postId);
      const post = { workspaceId, postId };
      await ctx.tenant(async (trx) => {
        const locked = await lockCurrent(trx, workspaceId, postId);
        const units = await postUnits(trx, workspaceId, locked);
        ctx.authorize('posts:draft', { workspaceId, postId, units });
        const rows = await lockDestinations(trx, workspaceId, postId);
        if (rows.some(isLive)) {
          throw new HttpError(
            'destination_live',
            'A destination of this post is publishing or still has parts to send.',
          );
        }
        await refuseKeyWhileInDoubt(trx, ctx, workspaceId, rows);
        const pending = rows.filter((row) => STOPPED.has(row.state));
        if (pending.length > 0) {
          ctx.authorize('posts:cancel', { workspaceId, postId, units });
          await cancelLocked(
            trx,
            ctx,
            post,
            pending.map((row) => ({ row, reason: 'user_canceled' })),
          );
        }
        await empty(trx, workspaceId, { by: 'post', postId }, 'post_deleted');
        const approvalRequestId = await closeRequest(
          trx,
          workspaceId,
          { postId },
          { state: 'voided', reason: 'post_deleted' },
        );
        const postVersion = await bumpPost(trx, workspaceId, postId, {
          deleted_at: sql<Date>`now()`,
        });
        await writePostAudit(trx, {
          ctx,
          post,
          action: 'post.deleted',
          postVersion,
          approvalRequestId,
        });
      });
      return { body: undefined };
    }),
  ];
}

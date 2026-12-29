import { defineRoute } from '@kronaut/contract';
import type { DestinationState } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import * as z from 'zod';
import {
  bumpPost,
  destinationRef,
  type LockedDestination,
} from '../../access/post-access/locks.ts';
import { HttpError } from '../../base/http/errors.ts';
import { ExpectedVersion } from '../../base/http/params.ts';
import { type BoundRoute, bindRoute } from '../../base/http/request.ts';
import type { PostRouteDeps } from '../../flow/posts/deps.ts';
import { discardPublishProgress } from '../../flow/posts/draft/progress.ts';
import { PostSchema, readPost } from '../../flow/posts/read/dto.ts';
import { UNFROZEN } from '../../flow/posts/schedule/freeze.ts';
import { refuseAskedCancel } from '../../flow/posts/schedule/permission.ts';
import { recordPostSettlement } from '../../identity/webhooks/events.ts';
import { postPolicy } from '../../policy/approval-policy/policy.ts';
import { transition } from '../../steps/publish/transition.ts';
import { auditResolution, DestinationParams, lockMove, lockTarget } from './locked.ts';

const RETURNABLE: ReadonlySet<DestinationState> = new Set(['failed']);

const returnToDraftRoute = defineRoute({
  id: 'destinations.return_to_draft',
  method: 'POST',
  path: '/v1/workspaces/:workspaceId/posts/:postId/destinations/:destinationId/return-to-draft',
  auth: ['session', 'grant'],
  action: 'posts:schedule',
  params: DestinationParams,
  body: z.object({ expectedVersion: ExpectedVersion }),
  response: PostSchema,
  idempotency: true,
  summary: 'Return a failed destination to draft',
  description:
    "Takes a failed destination whose provider needs a person's consent back to an unscheduled draft, clearing its frozen content and its approval binding; the rest of the post stays as it is. From there a person schedules it with fresh consent, or a new approval is requested. Any other provider is 409, and so is a key or agent when someone asked to cancel it. A destination with a part that went out, or may have, is 409 destination_live: sending it again risks a duplicate public post.",
  tags: ['destinations'],
});

// Not refuseLive: its unconfirmed rule covers standing approvals only, and a maybe-live part sent again duplicates.
async function refuseMaybeLive(trx: TenantDb, workspaceId: string, row: LockedDestination) {
  const live = await trx
    .selectFrom('destination_items')
    .select('position')
    .where('workspace_id', '=', workspaceId)
    .where('destination_id', '=', row.id)
    .where('state', 'in', ['sending', 'confirmed', 'unconfirmed'])
    .executeTakeFirst();
  if (live !== undefined || row.restore_doubt) {
    throw new HttpError('destination_live', 'Part of this destination went out, or may have.');
  }
}

export function returnToDraftRoutes(deps: PostRouteDeps): BoundRoute[] {
  return [
    bindRoute(returnToDraftRoute, async ({ params, body }, ctx) => {
      const post = await ctx.tenant(async (trx) => {
        const target = await lockTarget(trx, params);
        const { workspaceId, postId, units } = target;
        // As posts.unschedule: going back to draft sends nothing, so no approval is owed here.
        ctx.authorize('posts:schedule', { workspaceId, postId, units }, { approval: 'approved' });
        const { row } = await lockMove(trx, target, {
          destinationId: params.destinationId,
          expectedVersion: body.expectedVersion,
          to: 'draft',
          from: RETURNABLE,
        });
        if (deps.providers.get(row.provider)?.manifest.consentSettings === undefined) {
          throw new HttpError(
            'conflict',
            'Only a destination that needs consent returns to draft.',
          );
        }
        refuseAskedCancel(ctx.principal, [row]);
        await refuseMaybeLive(trx, workspaceId, row);
        const version = await bumpPost(trx, workspaceId, postId);
        const ref = destinationRef(workspaceId, postId, row, row.frozen_post_version);
        await transition(trx, ref, { state: 'draft', reason: 'unscheduled', set: UNFROZEN });
        await discardPublishProgress(trx, workspaceId, [row.id]);
        await recordPostSettlement(trx, workspaceId, postId);
        await auditResolution(trx, ctx, target, {
          action: 'destination.returned_to_draft',
          row,
          postVersion: version,
          policy: await postPolicy(trx, workspaceId, postId),
        });
        return await readPost(trx, workspaceId, postId, ctx.principal);
      });
      return { body: post };
    }),
  ];
}

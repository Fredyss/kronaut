import { randomUUID } from 'node:crypto';
import { defineRoute } from '@kronaut/contract';
import type { ScopeUnit } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import * as z from 'zod';
import { auditActor, writeDestinationAudit } from '../../../access/audit/write.ts';
import {
  bumpPost,
  checkVersion,
  destinationRef,
  type LockedDestination,
  lockCurrent,
  lockDestinations,
  type PostRef,
} from '../../../access/post-access/locks.ts';
import { postUnits } from '../../../access/post-access/units.ts';
import { HttpError } from '../../../base/http/errors.ts';
import { ExpectedVersion, PostParams, pathId } from '../../../base/http/params.ts';
import { type BoundRoute, bindRoute, type RequestContext } from '../../../base/http/request.ts';
import { recordPostSettlement } from '../../../identity/webhooks/events.ts';
import { dequeuePublish } from '../../../infrastructure/jobs/destination-jobs.ts';
import { postPolicy } from '../../../policy/approval-policy/policy.ts';
import { refuseKeyInDoubt } from '../../../steps/publish/maybe-live.ts';
import { transition } from '../../../steps/publish/transition.ts';
import { discardPublishProgress, refuseLive } from '../draft/progress.ts';
import { PostSchema, readPost } from '../read/dto.ts';
import { UNFROZEN } from './freeze.ts';
import { refuseAskedCancel } from './permission.ts';

const UNSCHEDULABLE: ReadonlySet<string> = new Set(['scheduled', 'retry_wait']);

const postUnscheduleRoute = defineRoute({
  id: 'posts.unschedule',
  method: 'POST',
  path: '/v1/workspaces/:workspaceId/posts/:postId/unschedule',
  auth: ['session', 'grant'],
  action: 'posts:schedule',
  params: PostParams,
  body: z.object({ expectedVersion: ExpectedVersion }),
  response: PostSchema,
  idempotency: true,
  summary: 'Unschedule a post',
  description:
    'Every scheduled or retrying destination goes back to an editable draft. 409 for a key or agent when someone asked to cancel one that is retrying, and 409 destination_live for one that may have gone out before a restore: send it again or cancel it. For a key or agent it is 403 forbidden while one may already be live.',
  tags: ['posts'],
});

export function authorizeUnschedule(
  ctx: RequestContext,
  workspaceId: string,
  postId: string,
  units: readonly ScopeUnit[],
): void {
  // posts:schedule always owes an approval; removing a schedule publishes nothing, so none is owed here.
  ctx.authorize('posts:schedule', { workspaceId, postId, units }, { approval: 'approved' });
}

export async function unscheduleLocked(
  trx: TenantDb,
  workspaceId: string,
  postId: string,
  rows: readonly LockedDestination[],
): Promise<ReadonlySet<string>> {
  const targets = rows.filter((row) => UNSCHEDULABLE.has(row.state));
  if (targets.length === 0) {
    throw new HttpError('conflict', 'The post has no scheduled destination.');
  }
  await refuseLive(
    trx,
    workspaceId,
    targets.map((row) => row.id),
  );
  await bumpPost(trx, workspaceId, postId, {
    schedule_mode: 'unscheduled',
    schedule_local: null,
    schedule_tz: null,
  });
  for (const row of targets) {
    await transition(trx, destinationRef(workspaceId, postId, row, row.frozen_post_version), {
      state: 'draft',
      reason: 'unscheduled',
      set: UNFROZEN,
    });
    await dequeuePublish(trx, row.id);
  }
  await discardPublishProgress(
    trx,
    workspaceId,
    targets.map((row) => row.id),
  );
  await recordPostSettlement(trx, workspaceId, postId);
  return new Set(targets.map((row) => row.id));
}

async function auditUnscheduled(
  trx: TenantDb,
  ctx: RequestContext,
  post: PostRef,
  rows: readonly LockedDestination[],
): Promise<void> {
  const actor = await auditActor(trx, post.workspaceId, ctx);
  const policy = await postPolicy(trx, post.workspaceId, post.postId);
  const correlationId = randomUUID();
  for (const row of rows) {
    await writeDestinationAudit(trx, {
      ...{ ctx, actor, post, row, policy, correlationId },
      action: 'destination.unscheduled',
      postVersion: row.frozen_post_version,
      errorCode: null,
    });
  }
}

export function unscheduleRoutes(): BoundRoute[] {
  return [
    bindRoute(postUnscheduleRoute, async ({ params, body }, ctx) => {
      const workspaceId = pathId('workspace', params.workspaceId);
      const postId = pathId('post', params.postId);
      const post = await ctx.tenant(async (trx) => {
        const locked = await lockCurrent(trx, workspaceId, postId);
        const units = await postUnits(trx, workspaceId, locked);
        authorizeUnschedule(ctx, workspaceId, postId, units);
        checkVersion(locked, body.expectedVersion);
        const rows = await lockDestinations(trx, workspaceId, postId);
        const waiting = rows.filter((row) => UNSCHEDULABLE.has(row.state));
        refuseAskedCancel(ctx.principal, waiting);
        await refuseKeyInDoubt(trx, workspaceId, ctx.principal, waiting);
        const moved = await unscheduleLocked(trx, workspaceId, postId, rows);
        const changed = rows.filter((row) => moved.has(row.id));
        await auditUnscheduled(trx, ctx, { workspaceId, postId }, changed);
        return await readPost(trx, workspaceId, postId, ctx.principal);
      });
      return { body: post };
    }),
  ];
}

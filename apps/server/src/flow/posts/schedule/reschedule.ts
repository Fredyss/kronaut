import { defineRoute } from '@kronaut/contract';
import type { Principal } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import * as z from 'zod';
import {
  checkVersion,
  destinationRows,
  type LockedDestination,
  lockCurrent,
  lockDestinations,
} from '../../../access/post-access/locks.ts';
import { postUnits } from '../../../access/post-access/units.ts';
import { HttpError } from '../../../base/http/errors.ts';
import { InstantFields, PostParams, pathId } from '../../../base/http/params.ts';
import { type BoundRoute, bindRoute } from '../../../base/http/request.ts';
import { refuseKeyInDoubt } from '../../../steps/publish/maybe-live.ts';
import type { PostRouteDeps } from '../deps.ts';
import { refuseHeld } from '../draft/progress.ts';
import { PostSchema, readPost } from '../read/dto.ts';
import { damagedOfPost } from './content.ts';
import { authorizeSchedule } from './permission.ts';
import { type KeptResend, RESEND_RULE, ResendField, refuseKeyAcknowledgement } from './resend.ts';
import {
  CONSENT_RULE,
  ConsentField,
  ScheduleCommon,
  type ScheduleRun,
  scheduleLocked,
} from './schedule.ts';
import { endCoverLocked, requestEnder } from './standing-end.ts';
import { authorizeUnschedule, unscheduleLocked } from './unschedule.ts';

const IN_FLIGHT: ReadonlySet<string> = new Set(['publishing', 'verifying', 'retry_wait']);

const postRescheduleRoute = defineRoute({
  id: 'posts.reschedule',
  method: 'POST',
  path: '/v1/workspaces/:workspaceId/posts/:postId/reschedule',
  auth: ['session', 'grant'],
  action: 'posts:schedule',
  params: PostParams,
  body: z.object({ ...ScheduleCommon, ...ConsentField, ...ResendField, ...InstantFields }),
  response: PostSchema,
  idempotency: true,
  summary: 'Reschedule a post',
  description: `Unschedules and schedules again at a local time in a time zone, in one step. Every scheduled destination moves; a post with a destination publishing, verifying or waiting to retry is refused, and so is one that may have gone out before a restore (409 destination_live): send it again or cancel it. ${CONSENT_RULE} ${RESEND_RULE} Moving only the time keeps the acknowledgement a person gave. For a key or agent, moving a post that another key's standing approval covers is 403 forbidden while a destination may already be live.`,
  tags: ['posts'],
});

function checkReschedulable(rows: readonly LockedDestination[]): void {
  if (!rows.some((row) => row.state === 'scheduled')) {
    throw new HttpError('conflict', 'The post has no scheduled destination to move.');
  }
  if (rows.some((row) => IN_FLIGHT.has(row.state))) {
    throw new HttpError(
      'conflict',
      'The post is publishing or waiting to retry, so it cannot be moved now.',
    );
  }
}

// Only the key a standing approval covers may move its posts; anyone else's move ends the cover (ADR-0084).
function lostCover(
  principal: Principal | null,
  rows: readonly LockedDestination[],
): readonly LockedDestination[] {
  const key = principal?.kind === 'grant' ? principal.grantId : null;
  return rows.filter(
    (row) =>
      row.state === 'scheduled' &&
      row.standing_approval_id !== null &&
      row.scheduled_by_grant_id !== key,
  );
}

function keptBindings(rows: readonly LockedDestination[]): ReadonlyMap<string, string> {
  return new Map(
    rows.flatMap((row) =>
      row.state === 'scheduled' && row.approval_request_id !== null
        ? [[row.id, row.approval_request_id] as const]
        : [],
    ),
  );
}

async function selectKeptResends(
  trx: TenantDb,
  workspaceId: string,
  postId: string,
): Promise<ReadonlyMap<string, KeptResend>> {
  const rows = await trx
    .selectFrom('post_destinations')
    .select(['id', 'resend_send_id', 'content_hash'])
    .where('workspace_id', '=', workspaceId)
    .where('post_id', '=', postId)
    .where('state', '=', 'scheduled')
    .where('resend_send_id', 'is not', null)
    .execute();
  return new Map(
    rows.map((row) => [
      row.id,
      { sendId: row.resend_send_id as string, contentHash: row.content_hash as Buffer },
    ]),
  );
}

export function rescheduleRoutes(deps: PostRouteDeps): BoundRoute[] {
  return [
    bindRoute(postRescheduleRoute, async ({ params, body }, ctx) => {
      const workspaceId = pathId('workspace', params.workspaceId);
      const postId = pathId('post', params.postId);
      const post = await ctx.tenant(async (trx) => {
        const locked = await lockCurrent(trx, workspaceId, postId);
        const units = await postUnits(trx, workspaceId, locked);
        authorizeUnschedule(ctx, workspaceId, postId, units);
        const permission = await authorizeSchedule(trx, ctx, { workspaceId, locked, units });
        refuseKeyAcknowledgement(ctx.principal, body.acknowledgeDuplicate);
        checkVersion(locked, body.expectedVersion);
        const locks = await lockDestinations(trx, workspaceId, postId);
        checkReschedulable(locks);
        await refuseHeld(
          trx,
          workspaceId,
          locks.filter((row) => row.state === 'scheduled').map((row) => row.id),
        );
        const lost = lostCover(ctx.principal, locks);
        await refuseKeyInDoubt(trx, workspaceId, ctx.principal, lost);
        const by = await requestEnder(trx, workspaceId, ctx);
        await endCoverLocked(trx, { by, workspaceId, postId, rows: lost });
        const rows = locks.filter((row) => !lost.includes(row));
        if (!rows.some((row) => row.state === 'scheduled')) {
          return await readPost(trx, workspaceId, postId, ctx.principal);
        }
        const keptResends = await selectKeptResends(trx, workspaceId, postId);
        const moved = await unscheduleLocked(trx, workspaceId, postId, rows);
        const drafts = await destinationRows(trx, workspaceId, postId).execute();
        const run: ScheduleRun = {
          providers: deps.providers,
          now: ctx.now,
          workspaceId,
          locked,
          permission,
          damaged: await damagedOfPost(trx, deps.store, { workspaceId, postId }),
          via: ctx.via,
          requestId: ctx.requestId,
          rescheduled: true,
          body: { ...body, mode: 'instant' },
          only: moved,
          kept: keptBindings(rows),
          keptResends,
        };
        await scheduleLocked(trx, run, drafts);
        return await readPost(trx, workspaceId, postId, ctx.principal);
      });
      return { body: post };
    }),
  ];
}

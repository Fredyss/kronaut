import { defineRoute } from '@kronaut/contract';
import type { TenantDb } from '@kronaut/db';
import * as z from 'zod';
import type { LockedDestination } from '../../access/post-access/locks.ts';
import { HttpError } from '../../base/http/errors.ts';
import { unprocessable } from '../../base/http/issues.ts';
import { InstantFields } from '../../base/http/params.ts';
import { type BoundRoute, bindRoute, type RequestContext } from '../../base/http/request.ts';
import type { PostRouteDeps } from '../../flow/posts/deps.ts';
import { restartPublishProgress } from '../../flow/posts/draft/progress.ts';
import { PostSchema, readPost } from '../../flow/posts/read/dto.ts';
import { authorizeSchedule, refuseAskedCancel } from '../../flow/posts/schedule/permission.ts';
import {
  CONSENT_RULE,
  ConsentField,
  ScheduleCommon,
  type ScheduleRun,
  scheduleLocked,
} from '../../flow/posts/schedule/schedule.ts';
import { auditResolution, DestinationParams, lockMove, lockTarget, movableTo } from './locked.ts';

const RESENDABLE = movableTo('scheduled');
const KEY_ACKNOWLEDGES =
  'Only a person signed in can acknowledge a possible duplicate; an API key cannot.';

const Resend = {
  ...ScheduleCommon,
  ...ConsentField,
  acknowledgeDuplicate: z.boolean().optional(),
};

const sendAgainRoute = defineRoute({
  id: 'destinations.send_again',
  method: 'POST',
  path: '/v1/workspaces/:workspaceId/posts/:postId/destinations/:destinationId/send-again',
  auth: ['session', 'grant'],
  action: 'posts:schedule',
  params: DestinationParams,
  body: z.discriminatedUnion('mode', [
    z.object({ ...Resend, mode: z.literal('instant'), ...InstantFields }),
    z.strictObject({ ...Resend, mode: z.literal('asap') }),
  ]),
  response: PostSchema,
  idempotency: true,
  summary: 'Send a destination again',
  description: `Freezes and schedules a failed, blocked or unconfirmed destination again; parts already confirmed live are not sent twice. An unconfirmed one, or one with a part whose send was never confirmed, may already be live, so it needs acknowledgeDuplicate from a session; an API key sending that field is 403 forbidden. When the main post is live, the first open part goes out at the chosen time and later ones keep their delays; from a session that doesn't move the post's scheduled time, and a person's approval covers it for 7 days after the main post went live (then 422 rest_too_late). When someone asked to cancel it before it ended here, only a person can send it again (409 conflict for a key or agent). ${CONSENT_RULE} After a permanent failure the earlier consent no longer counts; a destination an approval binds then goes back to draft through return_to_draft.`,
  tags: ['destinations'],
});

function refuseKeyAcknowledgement(
  principal: RequestContext['principal'],
  acknowledged: boolean | undefined,
): void {
  if (acknowledged !== undefined && principal?.kind !== 'user') {
    throw new HttpError('forbidden', KEY_ACKNOWLEDGES);
  }
}

async function mayBeLive(
  trx: TenantDb,
  workspaceId: string,
  row: LockedDestination,
): Promise<boolean> {
  if (row.state === 'unconfirmed') return true;
  const sent = await trx
    .selectFrom('destination_items')
    .select('position')
    .where('workspace_id', '=', workspaceId)
    .where('destination_id', '=', row.id)
    .where('state', 'in', ['sending', 'unconfirmed'])
    .executeTakeFirst();
  return sent !== undefined;
}

export function sendAgainRoutes(deps: PostRouteDeps): BoundRoute[] {
  return [
    bindRoute(sendAgainRoute, async ({ params, body }, ctx) => {
      const post = await ctx.tenant(async (trx) => {
        const target = await lockTarget(trx, params);
        const { workspaceId, postId, locked } = target;
        const permission = await authorizeSchedule(trx, ctx, target);
        refuseKeyAcknowledgement(ctx.principal, body.acknowledgeDuplicate);
        const { row, rows } = await lockMove(trx, target, {
          destinationId: params.destinationId,
          expectedVersion: body.expectedVersion,
          to: 'scheduled',
          from: RESENDABLE,
        });
        refuseAskedCancel(ctx.principal, [row]);
        if (body.acknowledgeDuplicate !== true && (await mayBeLive(trx, workspaceId, row))) {
          throw unprocessable([{ path: 'body.acknowledgeDuplicate', code: 'duplicate_risk' }]);
        }
        const run: ScheduleRun = {
          providers: deps.providers,
          now: ctx.now,
          workspaceId,
          locked,
          permission,
          via: ctx.via,
          requestId: ctx.requestId,
          body,
          only: new Set([row.id]),
          from: RESENDABLE,
          resetProgress: restartPublishProgress,
        };
        const version = await scheduleLocked(trx, run, rows);
        await auditResolution(trx, ctx, target, {
          action: 'destination.resent',
          row,
          postVersion: version,
        });
        return await readPost(trx, workspaceId, postId, ctx.principal);
      });
      return { body: post };
    }),
  ];
}

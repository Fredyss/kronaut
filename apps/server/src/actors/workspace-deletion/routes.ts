import { defineRoute } from '@kronaut/contract';
import { SELF_ACTION } from '@kronaut/core';
import * as z from 'zod';
import { pathId } from '../../base/http/params.ts';
import { requireRecentReauth } from '../../base/http/recent-reauth.ts';
import { type BoundRoute, bindRoute, type RequestContext } from '../../base/http/request.ts';
import { GRACE_DAYS } from '../../base/workspaces/open.ts';
import {
  close,
  type DeletionCaller,
  type DeletionDeps,
  undo,
} from '../../flow/workspace-deletion/deletion.ts';
import { requireSession } from '../../identity/auth/events.ts';

const NAME_MAX_LENGTH = 200;
const REAUTH = 'Needs a password confirmed within the last 10 minutes (403 reauth_required).';

const deletionRoute = defineRoute({
  id: 'workspaces.delete',
  method: 'POST',
  path: '/v1/workspaces/:workspaceId/deletion',
  auth: 'session',
  action: 'workspace:delete',
  params: z.object({ workspaceId: z.string() }),
  body: z.strictObject({ name: z.string().trim().normalize('NFC').max(NAME_MAX_LENGTH) }),
  response: z.object({ deleteAfter: z.iso.datetime() }),
  idempotency: false,
  summary: 'Delete a workspace',
  description: `Closes the workspace at once: nobody gets in and nothing more is sent. It is removed for good ${GRACE_DAYS} days later, unless an owner undoes it. The body repeats the name of the workspace; another name is 422 unprocessable. 409 conflict while an export is being made. ${REAUTH} Owners only.`,
  tags: ['workspace'],
});

const undoRoute = defineRoute({
  id: 'workspaces.undo_deletion',
  method: 'POST',
  path: '/v1/me/closed-workspaces/:closedWorkspaceId/undo-deletion',
  auth: 'session',
  action: SELF_ACTION,
  params: z.object({ closedWorkspaceId: z.string() }),
  response: z.object({
    canceledPosts: z.number().int().nonnegative(),
    evergreenPosts: z.number().int().nonnegative(),
  }),
  idempotency: false,
  summary: 'Undo the deletion of a workspace',
  description: `Opens a workspace of yours again within ${GRACE_DAYS} days; after that it is 409 conflict. Anything but a closed workspace you own is 404. Posts that were scheduled stay canceled: \`canceledPosts\` counts them, and \`evergreenPosts\` those of them in the evergreen pool. Feeds stay paused. ${REAUTH}`,
  tags: ['workspace'],
});

function ownerOf(ctx: RequestContext): DeletionCaller {
  const session = requireSession(ctx);
  const principal = { kind: 'user', userId: session.userId } as const;
  return { principal, via: ctx.via, requestId: ctx.requestId, session };
}

export function workspaceDeletionRoutes(deps: DeletionDeps): BoundRoute[] {
  return [
    bindRoute(deletionRoute, async ({ params, body }, ctx) => {
      const workspaceId = pathId('workspace', params.workspaceId);
      ctx.authorize('workspace:delete', { workspaceId });
      requireRecentReauth(ctx);
      const at = await close(deps, { workspaceId, name: body.name }, ownerOf(ctx));
      return { body: { deleteAfter: at.toString({ smallestUnit: 'millisecond' }) } };
    }),
    bindRoute(undoRoute, async ({ params }, ctx) => {
      const workspaceId = pathId('workspace', params.closedWorkspaceId);
      requireRecentReauth(ctx);
      return { body: await undo(deps, workspaceId, ownerOf(ctx)) };
    }),
  ];
}

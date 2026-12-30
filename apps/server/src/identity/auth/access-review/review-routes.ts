import { defineRoute } from '@kronaut/contract';
import { encodePublicId, SELF_ACTION } from '@kronaut/core';
import * as z from 'zod';
import { HttpError } from '../../../base/http/errors.ts';
import { type BoundRoute, bindRoute } from '../../../base/http/request.ts';
import { recordEvent, requireSession, underLock } from '../events.ts';
import { actorOf, lockForSession } from '../reauth.ts';
import type { AuthDeps } from '../routes.ts';
import { ACCESS_REVIEWED, type SponsoredGrant, sponsoredGrants } from './due.ts';
import { lockSponsor } from './lock.ts';

const PATH = '/v1/me/access-review';
const SHOWN_MAX = 2000;
const ID_MAX_LENGTH = 64;

const ItemSchema = z.object({
  id: z.string(),
  kind: z.enum(['api_key', 'oauth']),
  name: z.string(),
  verifiedHost: z.string().nullable(),
  redirectHost: z.string().nullable(),
  workspaceId: z.string(),
  workspaceName: z.string(),
  canRevoke: z.boolean(),
  createdAt: z.iso.datetime(),
});

const listRoute = defineRoute({
  id: 'auth.access_review',
  method: 'GET',
  path: PATH,
  auth: 'session',
  action: SELF_ACTION,
  response: z.object({ items: z.array(ItemSchema) }),
  summary: 'The API keys and agents I answer for',
  description:
    "Every active API key and connected agent that the signed-in user sponsors, in all their workspaces. `accessReviewDue` in `GET /v1/me` says when the user has to check them: after a password or second factor change. `canRevoke` is false for a member who may not revoke; an owner or admin can. It is also false in a workspace that is closed for deletion. `verifiedHost` is the host that published the details of an agent's app; null means that nobody checked its name. `redirectHost` is where the app received its sign-in, null for a connection made before it was recorded. Both are always null for an API key.",
  tags: ['auth'],
});

const confirmRoute = defineRoute({
  id: 'auth.access_review_confirm',
  method: 'POST',
  path: PATH,
  auth: 'session',
  action: SELF_ACTION,
  body: z.strictObject({ shown: z.array(z.string().max(ID_MAX_LENGTH)).max(SHOWN_MAX) }),
  response: z.undefined(),
  status: 204,
  idempotency: false,
  summary: 'Confirm that the API keys and agents are mine',
  description:
    '`shown` holds the ids that the user saw. 409 when an active key or agent is missing from it: nothing is confirmed, so load the list again.',
  tags: ['auth'],
});

function itemOf(grant: SponsoredGrant) {
  const origin = grant.redirect_origin;
  return {
    id: encodePublicId('grant', grant.id),
    kind: grant.kind,
    name: grant.name,
    verifiedHost: grant.client_host,
    redirectHost: origin === null ? null : new URL(origin).host,
    workspaceId: encodePublicId('workspace', grant.workspace_id),
    workspaceName: grant.workspace_name,
    canRevoke: grant.can_revoke,
    createdAt: grant.created_at.toISOString(),
  };
}

export function accessReviewRoutes(deps: AuthDeps): BoundRoute[] {
  return [
    bindRoute(listRoute, async (_input, ctx) => {
      const session = requireSession(ctx);
      const grants = await deps.db.withActor(actorOf(session), (trx) =>
        sponsoredGrants(trx, session.userId),
      );
      return { body: { items: grants.map(itemOf) } };
    }),
    bindRoute(confirmRoute, async ({ body }, arrived) => {
      const session = requireSession(arrived);
      const { userId } = session;
      const shown = new Set(body.shown);
      await deps.db.withActor(actorOf(session), async (trx) => {
        await lockForSession(trx, deps, session);
        await lockSponsor(trx, userId);
        const ctx = underLock(deps, arrived);
        const grants = await sponsoredGrants(trx, userId);
        if (grants.some(({ id }) => !shown.has(encodePublicId('grant', id)))) {
          throw new HttpError('conflict', 'A key or agent was not in the list that was shown.');
        }
        await recordEvent(trx, ctx, { kind: ACCESS_REVIEWED, userId, detail: {} });
      });
      return { body: undefined };
    }),
  ];
}

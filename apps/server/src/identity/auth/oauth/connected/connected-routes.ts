import { defineRoute } from '@kronaut/contract';
import type { TenantDb } from '@kronaut/db';
import * as z from 'zod';
import { pathId } from '../../../../base/http/params.ts';
import { requireRecentReauth } from '../../../../base/http/recent-reauth.ts';
import { type BoundRoute, bindRoute } from '../../../../base/http/request.ts';
import { enqueueConnectionEnded } from '../../../../infrastructure/jobs/jobs.ts';
import { confirmGrant } from '../../grants/confirm.ts';
import { grantActor, revokeGrant } from '../../grants/save.ts';
import { CONNECTED_MAX, connectedDto, listConnected } from './connected.ts';

const PATH = '/v1/workspaces/:workspaceId/agent-auth/connected';
const RULES =
  'Owners and admins with access to the whole workspace only, signed in; never an API key.';

const ConnectedSchema = z.object({
  id: z.string(),
  clientName: z.string(),
  paused: z.boolean(),
  verifiedHost: z.string().nullable(),
  redirectHost: z.string().nullable(),
  loopback: z.boolean(),
  sponsorId: z.string(),
  sponsorName: z.string().nullable(),
  scopes: z.array(z.string()),
  resourceScope: z.enum(['workspace', 'restricted']),
  access: z
    .object({
      brandIds: z.array(z.string()),
      locationIds: z.array(z.string()),
      accountIds: z.array(z.string()),
    })
    .nullable(),
  connectedAt: z.iso.datetime(),
  lastUsedAt: z.iso.datetime().nullable(),
});

const listRoute = defineRoute({
  id: 'agent_auth.connected_list',
  method: 'GET',
  path: PATH,
  auth: 'session',
  action: 'grants:manage',
  params: z.object({ workspaceId: z.string() }),
  response: z.object({ items: z.array(ConnectedSchema) }),
  summary: "List the workspace's connected agents",
  description: `The live OAuth grants agents hold after a person allowed them, newest first, at most ${CONNECTED_MAX}. A revoked connection, or one whose refresh tokens all ran out (30 days unused, or 365 days after consent), is not listed. \`redirectHost\` is where the app received its sign-in, null for a connection made before it was recorded; \`loopback\` says it is the person's own device, and \`verifiedHost\` is null for an app that registered itself. \`paused\` marks one that a restore brought back and nobody has confirmed yet. \`lastUsedAt\` is when the agent last got a token. API keys are listed by grants.list. ${RULES}`,
  tags: ['agent-auth'],
});

const revokeRoute = defineRoute({
  id: 'agent_auth.connected_revoke',
  method: 'POST',
  path: `${PATH}/:grantId/revoke`,
  auth: 'session',
  action: 'grants:manage',
  params: z.object({ workspaceId: z.string(), grantId: z.string() }),
  response: z.undefined(),
  status: 204,
  idempotency: true,
  summary: 'Disconnect an agent',
  description: `Revokes the OAuth grant and every access and refresh token it holds, so the agent's next request fails and it must be allowed again. Posts it scheduled under a standing approval lose that cover right after, not in this call. Only OAuth grants can be revoked here; any other grant is 404. Revoking a revoked grant changes nothing. ${RULES}`,
  tags: ['agent-auth'],
});

const confirmRoute = defineRoute({
  id: 'agent_auth.connected_confirm',
  method: 'POST',
  path: `${PATH}/:grantId/confirm`,
  auth: 'session',
  action: 'grants:manage',
  params: z.object({ workspaceId: z.string(), grantId: z.string() }),
  response: z.undefined(),
  status: 204,
  idempotency: true,
  summary: 'Confirm a connected agent after a restore',
  description: `A restore pauses every connection it brings back: its requests are 403 grant_paused and it can't renew its sign-in (503) until it is confirmed here. An app that renewed its sign-in after the backup was made has to be connected again instead. Each standing approval it holds still needs its own confirmation. Confirming one that isn't paused changes nothing; one that has ended is 409 ended. It needs a sign-in of the last 10 minutes (403 reauth_required). ${RULES}`,
  tags: ['agent-auth'],
});

export interface ConnectedRouteDeps {
  readonly grantKey: Uint8Array;
}

export function connectedAgentRoutes({ grantKey }: ConnectedRouteDeps): BoundRoute[] {
  return [
    bindRoute(listRoute, async ({ params }, ctx) => {
      const { workspaceId } = grantActor(grantKey, ctx, params.workspaceId);
      const agents = await ctx.tenant((trx) => listConnected(trx, workspaceId));
      return { body: { items: agents.map((agent) => ConnectedSchema.parse(connectedDto(agent))) } };
    }),
    bindRoute(revokeRoute, async ({ params }, ctx) => {
      const actor = grantActor(grantKey, ctx, params.workspaceId);
      const { workspaceId, userId } = actor;
      const ended = (trx: TenantDb, grantId: string) =>
        enqueueConnectionEnded(trx, { workspaceId, grantId, endedBy: userId });
      await revokeGrant(actor, pathId('grant', params.grantId), ended, 'oauth');
      return { body: undefined };
    }),
    bindRoute(confirmRoute, async ({ params }, ctx) => {
      const actor = grantActor(grantKey, ctx, params.workspaceId);
      requireRecentReauth(ctx);
      await confirmGrant(actor, pathId('grant', params.grantId), 'oauth');
      return { body: undefined };
    }),
  ];
}

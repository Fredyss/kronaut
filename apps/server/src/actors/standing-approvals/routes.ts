import { defineRoute } from '@kronaut/contract';
import { decodePublicId } from '@kronaut/core';
import { Temporal } from 'temporal-polyfill';
import * as z from 'zod';
import { unprocessable } from '../../base/http/issues.ts';
import { pathId } from '../../base/http/params.ts';
import { requireRecentReauth } from '../../base/http/recent-reauth.ts';
import { type BoundRoute, bindRoute } from '../../base/http/request.ts';
import type { ProviderRegistry } from '../../base/providers/providers.ts';
import { confirmStanding } from './confirm.ts';
import { grantStanding } from './grant.ts';
import { revokeStanding } from './revoke.ts';
import {
  CHANNELS_MAX,
  DAILY_CAP_DEFAULT,
  DAILY_CAP_MAX,
  HISTORY_MAX,
  listStanding,
  readStandings,
  StandingApprovalSchema,
  WINDOW_MAX_DAYS,
} from './store.ts';

const PATH = '/v1/workspaces/:workspaceId/standing-approvals';
const WorkspaceParams = z.object({ workspaceId: z.string() });

const RULES =
  'Session only: no agent can list, grant, change or revoke a standing approval, not even the one it covers (ADR-0084, ADR-0101).';

const listRoute = defineRoute({
  id: 'standing_approvals.list',
  method: 'GET',
  path: PATH,
  auth: 'session',
  action: 'channels:read',
  params: WorkspaceParams,
  query: z.object({
    channel: z.string().optional(),
    grant: z.string().optional(),
    live: z.enum(['true', 'false']).optional(),
  }),
  response: z.object({ items: z.array(StandingApprovalSchema) }),
  summary: 'List standing approvals',
  description: `Newest first, at most ${HISTORY_MAX}, or all with live=true (one for each agent and channel). Filter by channel or by agent (an API key or a connected agent); live=true leaves out revoked ones, and those whose agent has ended (\`agent.ended\`: revoked, expired or disconnected) once no waiting post uses them. \`used\` counts the destinations scheduled under it that are not back in draft or canceled; a canceled one that went out, or may have, still counts. A member limited to some channels sees only those. ${RULES}`,
  tags: ['standing-approvals'],
});

const grantRoute = defineRoute({
  id: 'standing_approvals.grant',
  method: 'POST',
  path: PATH,
  auth: 'session',
  action: 'approvals:decide',
  params: WorkspaceParams,
  body: z.strictObject({
    grantId: z.string(),
    channelIds: z.array(z.string()).min(1).max(CHANNELS_MAX),
    windowStart: z.iso.datetime({ offset: true }).optional(),
    windowEnd: z.iso.datetime({ offset: true }),
    dailyCap: z.number().int().min(1).max(DAILY_CAP_MAX).optional(),
  }),
  response: z.object({ items: z.array(StandingApprovalSchema) }),
  status: 201,
  idempotency: true,
  summary: 'Grant standing approvals',
  description: `One for each channel in \`channelIds\`, all with this window and cap, answered in that order; if one channel is refused, none is granted, and the detail path names it (403 out_of_scope or self_approval, 422 not_found, and the codes below). Posts this agent (an API key or a connected agent) writes for the channel, scheduled inside the window, may be scheduled without an approval of each one. The window starts now or later and ends at most ${WINDOW_MAX_DAYS} days from now; the daily cap (default ${DAILY_CAP_DEFAULT}, at most ${DAILY_CAP_MAX}) counts the destinations scheduled for one calendar day in the workspace's time zone. It needs the right to approve on the channel and a recent sign-in, like an approval; the agent's sponsor may grant one only where the channel's policy allows self-approval. A policy that asks for more than one approval is 422 policy_needs_more_approvals, and a channel whose provider needs a person's consent on each post is 422 cannot_schedule. A connected agent without \`posts:schedule\` is 422 cannot_schedule, and one whose redirect host was never recorded is 422 reconnect_first. An agent that already has one on the channel is 409 already_granted: revoke it first. It can't be changed. ${RULES}`,
  tags: ['standing-approvals'],
});

const revokeRoute = defineRoute({
  id: 'standing_approvals.revoke',
  method: 'POST',
  path: `${PATH}/:standingApprovalId/revoke`,
  auth: 'session',
  action: 'channels:read',
  params: z.object({ workspaceId: z.string(), standingApprovalId: z.string() }),
  response: z.undefined(),
  status: 204,
  idempotency: true,
  summary: 'Revoke a standing approval',
  description: `Every destination still scheduled under it goes back to draft at once (approval_voided), or to blocked (policy_denied) if part of it is already live; one retrying loses its cover at its next attempt. Anyone who may cancel posts on the channel may revoke it, as may its granter and the agent's sponsor, without a recent sign-in. Revoking a revoked one changes nothing. ${RULES}`,
  tags: ['standing-approvals'],
});

const confirmRoute = defineRoute({
  id: 'standing_approvals.confirm',
  method: 'POST',
  path: `${PATH}/:standingApprovalId/confirm`,
  auth: 'session',
  action: 'approvals:decide',
  params: z.object({ workspaceId: z.string(), standingApprovalId: z.string() }),
  response: z.undefined(),
  status: 204,
  idempotency: true,
  summary: 'Confirm a standing approval after a restore',
  description: `A restore pauses every standing approval it brings back (\`paused\`), and it covers no post until it is confirmed here. That takes an owner or admin with the whole workspace who could grant the same one today, with a sign-in of the last 10 minutes (403 reauth_required). Its granter, window and cap stay. While its agent is paused it is 409 agent_paused, one that has ended is 409 ended, and one whose granter could no longer grant it is 409 granter: revoke it, and someone who may approve grants a new one. Confirming one that isn't paused changes nothing. ${RULES}`,
  tags: ['standing-approvals'],
});

function optionalId(
  kind: 'socialAccount' | 'grant',
  value: string | undefined,
): string | undefined {
  if (value === undefined) return undefined;
  return decodePublicId(kind, value) ?? '00000000-0000-0000-0000-000000000000';
}

function bodyId(kind: 'socialAccount' | 'grant', value: string, path: string): string {
  const id = decodePublicId(kind, value);
  if (id === null) throw unprocessable([{ path, code: 'not_found' }]);
  return id;
}

function channelIds(values: readonly string[]): string[] {
  const ids = values.map((value, index) =>
    bodyId('socialAccount', value, `body.channelIds.${index}`),
  );
  const repeated = ids.findIndex((id, index) => ids.indexOf(id) !== index);
  if (repeated >= 0) {
    throw unprocessable([{ path: `body.channelIds.${repeated}`, code: 'duplicate' }]);
  }
  return ids;
}

export interface StandingRouteDeps {
  readonly providers: ProviderRegistry;
}

export function standingApprovalRoutes(deps: StandingRouteDeps): BoundRoute[] {
  return [
    bindRoute(listRoute, async ({ params, query }, ctx) => {
      const workspaceId = pathId('workspace', params.workspaceId);
      const scope = ctx.readScope('channels:read', workspaceId).filter();
      const channelId = optionalId('socialAccount', query.channel);
      const grantId = optionalId('grant', query.grant);
      const items = await ctx.tenant((trx) =>
        listStanding(trx, {
          workspaceId,
          ...(channelId === undefined ? {} : { channelId }),
          ...(grantId === undefined ? {} : { grantId }),
          liveOnly: query.live === 'true',
          scope,
        }),
      );
      return { body: { items } };
    }),
    bindRoute(grantRoute, async ({ params, body }, ctx) => {
      const workspaceId = pathId('workspace', params.workspaceId);
      const input = {
        workspaceId,
        grantId: bodyId('grant', body.grantId, 'body.grantId'),
        accountIds: channelIds(body.channelIds),
        windowStart:
          body.windowStart === undefined ? undefined : Temporal.Instant.from(body.windowStart),
        windowEnd: Temporal.Instant.from(body.windowEnd),
        dailyCap: body.dailyCap,
      };
      const granted = await ctx.tenant(async (trx) => {
        const ids = await grantStanding(trx, ctx, input, deps.providers);
        return await readStandings(trx, workspaceId, ids);
      });
      return { status: 201, body: { items: granted } };
    }),
    bindRoute(revokeRoute, async ({ params }, ctx) => {
      const workspaceId = pathId('workspace', params.workspaceId);
      const id = pathId('standingApproval', params.standingApprovalId);
      await ctx.tenant((trx) => revokeStanding(trx, ctx, workspaceId, id));
      return { status: 204, body: undefined };
    }),
    bindRoute(confirmRoute, async ({ params }, ctx) => {
      const workspaceId = pathId('workspace', params.workspaceId);
      const id = pathId('standingApproval', params.standingApprovalId);
      requireRecentReauth(ctx);
      await ctx.tenant((trx) => confirmStanding(trx, ctx, { workspaceId, id }, deps.providers));
      return { status: 204, body: undefined };
    }),
  ];
}

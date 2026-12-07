import { defineRoute } from '@kronaut/contract';
import { decodePublicId } from '@kronaut/core';
import { Temporal } from 'temporal-polyfill';
import * as z from 'zod';
import { HttpError } from '../../base/http/errors.ts';
import { unprocessable } from '../../base/http/issues.ts';
import { pathId } from '../../base/http/params.ts';
import { type BoundRoute, bindRoute } from '../../base/http/request.ts';
import type { ProviderRegistry } from '../../base/providers/providers.ts';
import { grantStanding } from './grant.ts';
import { revokeStanding } from './revoke.ts';
import {
  DAILY_CAP_DEFAULT,
  DAILY_CAP_MAX,
  listStanding,
  readStanding,
  StandingApprovalSchema,
  WINDOW_MAX_DAYS,
} from './store.ts';

const PATH = '/v1/workspaces/:workspaceId/standing-approvals';
const WorkspaceParams = z.object({ workspaceId: z.string() });

const RULES =
  'Session only: no API key can list, grant, change or revoke a standing approval, not even the key it covers (ADR-0084).';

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
  description: `Newest first, at most 200. Filter by channel or by API key; live=true leaves out revoked ones. \`used\` counts the destinations scheduled under it that are not back in draft or canceled; a canceled one that went out, or may have, still counts. A member limited to some channels sees only those. ${RULES}`,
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
    channelId: z.string(),
    windowStart: z.iso.datetime({ offset: true }).optional(),
    windowEnd: z.iso.datetime({ offset: true }),
    dailyCap: z.number().int().min(1).max(DAILY_CAP_MAX).optional(),
  }),
  response: StandingApprovalSchema,
  status: 201,
  idempotency: true,
  summary: 'Grant a standing approval',
  description: `Posts this API key writes for this channel, scheduled inside the window, may be scheduled without an approval of each one. The window starts now or later and ends at most ${WINDOW_MAX_DAYS} days from now; the daily cap (default ${DAILY_CAP_DEFAULT}, at most ${DAILY_CAP_MAX}) counts the destinations scheduled for one calendar day in the workspace's time zone. It needs the right to approve on the channel and a recent sign-in, like an approval; the key's sponsor may grant one only where the channel's policy allows self-approval. A policy that asks for more than one approval is 422 policy_needs_more_approvals, and a channel whose provider needs a person's consent on each post is 422 cannot_schedule. A key that already has a live one on the channel is 409: revoke it first. It can't be changed. ${RULES}`,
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
  description: `Every destination still scheduled under it goes back to draft at once (approval_voided), or to blocked (policy_denied) if part of it is already live; one retrying loses its cover at its next attempt. Anyone who may cancel posts on the channel may revoke it, as may its granter and the key's sponsor, without a recent sign-in. Revoking a revoked one changes nothing. ${RULES}`,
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

export interface StandingRouteDeps {
  readonly providers: ProviderRegistry;
}

export function standingApprovalRoutes(deps: StandingRouteDeps): BoundRoute[] {
  return [
    bindRoute(listRoute, async ({ params, query }, ctx) => {
      const workspaceId = pathId('workspace', params.workspaceId);
      const decision = ctx.authorize('channels:read', { workspaceId });
      const channelId = optionalId('socialAccount', query.channel);
      const grantId = optionalId('grant', query.grant);
      const items = await ctx.tenant((trx) =>
        listStanding(trx, {
          workspaceId,
          ...(channelId === undefined ? {} : { channelId }),
          ...(grantId === undefined ? {} : { grantId }),
          liveOnly: query.live === 'true',
          scope: decision.kind === 'allow_scoped' ? decision.scope : null,
        }),
      );
      return { body: { items } };
    }),
    bindRoute(grantRoute, async ({ params, body }, ctx) => {
      const workspaceId = pathId('workspace', params.workspaceId);
      const input = {
        workspaceId,
        grantId: bodyId('grant', body.grantId, 'body.grantId'),
        accountId: bodyId('socialAccount', body.channelId, 'body.channelId'),
        windowStart:
          body.windowStart === undefined ? undefined : Temporal.Instant.from(body.windowStart),
        windowEnd: Temporal.Instant.from(body.windowEnd),
        dailyCap: body.dailyCap,
      };
      const granted = await ctx.tenant(async (trx) => {
        const id = await grantStanding(trx, ctx, input, deps.providers);
        return await readStanding(trx, workspaceId, id);
      });
      if (granted === undefined) throw new HttpError('internal', 'The standing approval vanished.');
      return { status: 201, body: granted };
    }),
    bindRoute(revokeRoute, async ({ params }, ctx) => {
      const workspaceId = pathId('workspace', params.workspaceId);
      const id = pathId('standingApproval', params.standingApprovalId);
      await ctx.tenant((trx) => revokeStanding(trx, ctx, workspaceId, id));
      return { status: 204, body: undefined };
    }),
  ];
}

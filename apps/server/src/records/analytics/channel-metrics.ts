import { defineRoute } from '@kronaut/contract';
import * as z from 'zod';
import { requireChannel } from '../../access/channels/channel-ref.ts';
import { scopeUnit } from '../../access/post-access/units.ts';
import { pathId } from '../../base/http/params.ts';
import { type BoundRoute, bindRoute } from '../../base/http/request.ts';
import { DayValue, DEFAULT_DAYS, dayRange, MAX_DAYS } from './day-range.ts';
import { readFollowers } from './follower-series.ts';

export const ChannelMetricsSchema = z.object({
  followers: z.array(DayValue),
  before: DayValue.nullable(),
});

export const channelMetricsRoute = defineRoute({
  id: 'analytics.channel_metrics',
  method: 'GET',
  path: '/v1/workspaces/:workspaceId/channels/:channelId/metrics',
  auth: ['session', 'grant'],
  action: 'analytics:read',
  params: z.object({ workspaceId: z.string(), channelId: z.string() }),
  query: z.object({ from: z.string().optional(), to: z.string().optional() }),
  response: ChannelMetricsSchema,
  summary: "Read a channel's metrics",
  description: `The daily follower counts in [from, to] (UTC dates, both included; default from ${DEFAULT_DAYS} days before today up to today; at most ${MAX_DAYS} days). A day is listed only when the count changed; a null value means the network did not report it. \`before\` is the last count before \`from\`, the value in effect at the start of the range.`,
  tags: ['analytics'],
});

export function bindChannelMetrics(): BoundRoute {
  return bindRoute(channelMetricsRoute, async ({ params, query }, ctx) => {
    const workspaceId = pathId('workspace', params.workspaceId);
    const accountId = pathId('socialAccount', params.channelId);
    const range = dayRange(query, ctx.now);
    const body = await ctx.tenant(async (trx) => {
      const account = await requireChannel(trx, { workspaceId, accountId });
      const unit = scopeUnit(account.id, account.brand_id, account.location_id);
      ctx.authorize('analytics:read', { workspaceId, units: [unit] });
      const followers = await readFollowers(trx, workspaceId, [account.id], range);
      return followers.get(account.id) ?? { followers: [], before: null };
    });
    return { body };
  });
}

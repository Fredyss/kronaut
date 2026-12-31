import { defineRoute } from '@kronaut/contract';
import type { ProviderManifest } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import * as z from 'zod';
import { requireChannel } from '../../access/channels/channel-ref.ts';
import { scopeUnit } from '../../access/post-access/units.ts';
import { pathId } from '../../base/http/params.ts';
import { type BoundRoute, bindRoute } from '../../base/http/request.ts';
import type { ProviderRegistry } from '../../base/providers/providers.ts';
import { BestTimes, type BestTimesRequest, readBestTimes } from './best-times/read.ts';
import { DayValue, DEFAULT_DAYS, dayRange, MAX_DAYS } from './day-range.ts';
import { readFollowers } from './follower-series.ts';

const ChannelMetricsSchema = z.object({
  followers: z.array(DayValue),
  before: DayValue.nullable(),
  bestTimes: BestTimes.nullable(),
});

const channelMetricsRoute = defineRoute({
  id: 'analytics.channel_metrics',
  method: 'GET',
  path: '/v1/workspaces/:workspaceId/channels/:channelId/metrics',
  auth: ['session', 'grant'],
  action: 'analytics:read',
  params: z.object({ workspaceId: z.string(), channelId: z.string() }),
  query: z.object({ from: z.string().optional(), to: z.string().optional() }),
  response: ChannelMetricsSchema,
  summary: "Read a channel's metrics",
  description: `The daily follower counts in [from, to] (UTC dates, both included; default from ${DEFAULT_DAYS} days before today up to today; at most ${MAX_DAYS} days). A day is listed only when the count changed; a null value means the network did not report it. \`before\` is the last count before \`from\`, the value in effect at the start of the range. \`bestTimes\` names up to three times whose posts did better than similar ones at other times, whatever the range: it compares the posts of the last 180 days whose numbers were read a week after publishing by weekday or weekend and by hour in the workspace's time zone. \`ratio\` says how many times the usual number of similar posts at other times (same weeks, day of the week and type) a typical post of that time got (\`measure\`: views, or engagements where the network reports too few views), \`posts\` how many posts it rests on, \`minute\` the five minutes most of them went out in, \`nextAt\` the next such time. A time is named only from 5 posts and 1.2 times on, and when it did better week after week, too clearly for chance, which takes about three months of posts. \`times\` stays empty below \`postsNeeded\` posts or when no time stands out. It is null for a network that reports no numbers, or whose rules forbid comparing them (YouTube). A restricted key counts only the posts it may read whole. Nothing is scheduled by it.`,
  tags: ['analytics'],
});

async function bestTimesOf(
  trx: TenantDb,
  request: BestTimesRequest,
  manifest: ProviderManifest | undefined,
) {
  if (manifest?.capabilities.analytics !== true) return null;
  if (manifest.analytics?.noDerivedMetrics === true) return null;
  return await readBestTimes(trx, request);
}

export function bindChannelMetrics(providers: ProviderRegistry): BoundRoute {
  return bindRoute(channelMetricsRoute, async ({ params, query }, ctx) => {
    const workspaceId = pathId('workspace', params.workspaceId);
    const accountId = pathId('socialAccount', params.channelId);
    const range = dayRange(query, ctx.now);
    const body = await ctx.tenant(async (trx) => {
      const account = await requireChannel(trx, { workspaceId, accountId });
      const unit = scopeUnit(account.id, account.brand_id, account.location_id);
      ctx.authorize('analytics:read', { workspaceId, units: [unit] });
      const manifest = providers.get(account.provider)?.manifest;
      const scope = ctx.readScope('analytics:read', workspaceId).filter();
      const request = { workspaceId, accountId: account.id, scope, now: ctx.now };
      const bestTimes = await bestTimesOf(trx, request, manifest);
      const followers = await readFollowers(trx, workspaceId, [account.id], range);
      return { ...(followers.get(account.id) ?? { followers: [], before: null }), bestTimes };
    });
    return { body };
  });
}

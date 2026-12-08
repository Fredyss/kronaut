import type { DocJson } from '@kronaut/compose';
import { encodePublicId, POST_METRICS } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { excerptOf, loadMains } from '../../../access/post-access/reads.ts';
import type { DayRange } from '../day-range.ts';
import { readFollowers } from '../follower-series.ts';
import { type AccountFilter, accountRows, type SummaryScope } from './channels.ts';
import {
  channelMetricSums,
  channelTotals,
  dayTotals,
  type ScoredDestination,
  scoreDestinations,
  topDestinations,
} from './fold.ts';
import { destinationMetricRows } from './posts.ts';
import { type Summary, SummarySchema } from './schema.ts';
import { sumTotals, totalsOf } from './totals.ts';

async function channelSummaries(
  trx: TenantDb,
  scope: SummaryScope,
  accounts: readonly { readonly id: string; readonly provider: string }[],
  scored: readonly ScoredDestination[],
) {
  const totals = channelTotals(scored);
  const sums = channelMetricSums(scored);
  const followers = await readFollowers(trx, scope.workspaceId, scope.accountIds, scope.range);
  return accounts.flatMap((account) => {
    const own = followers.get(account.id) ?? { followers: [], before: null };
    const total = totalsOf(totals.get(account.id), sums.get(account.id) ?? {});
    if (total.destinations === 0 && own.followers.length === 0 && own.before === null) return [];
    return [
      {
        channelId: encodePublicId('socialAccount', account.id),
        provider: account.provider,
        ...total,
        ...own,
      },
    ];
  });
}

async function topPosts(
  trx: TenantDb,
  workspaceId: string,
  scored: readonly ScoredDestination[],
  showPosts: boolean,
) {
  const rows = topDestinations(scored);
  if (rows.length === 0) return [];
  const mains = showPosts
    ? await loadMains(trx, workspaceId, [...new Set(rows.map((row) => row.post_id))])
    : [];
  const excerpts = new Map(
    mains.map((main) => [main.post_id, excerptOf(main.doc as unknown as DocJson)]),
  );
  return rows.map((row) => ({
    postId: encodePublicId('post', row.post_id),
    destinationId: encodePublicId('destination', row.id),
    channelId: encodePublicId('socialAccount', row.social_account_id),
    publishedAt: row.published_at.toISOString(),
    remoteUrl: showPosts ? row.remote_url : null,
    excerpt: showPosts ? (excerpts.get(row.post_id) ?? '') : null,
    engagements: row.engagements,
    views: row.views,
    metrics: Object.fromEntries(
      POST_METRICS.flatMap((metric) =>
        row.metrics.has(metric) ? [[metric, row.metrics.get(metric) ?? null]] : [],
      ),
    ),
  }));
}

export interface SummaryRequest {
  readonly workspaceId: string;
  readonly range: DayRange;
  readonly filter: AccountFilter;
  readonly showPosts: boolean;
}

export function emptySummary(range: DayRange): Summary {
  return { ...range, totals: sumTotals([]), channels: [], days: [], topPosts: [] };
}

export async function readSummary(trx: TenantDb, request: SummaryRequest): Promise<Summary> {
  const { workspaceId, range, filter } = request;
  const accounts = await accountRows(trx, workspaceId, filter);
  if (accounts.length === 0) return emptySummary(range);
  const scope: SummaryScope = {
    workspaceId,
    scope: filter.scope,
    accountIds: accounts.map((account) => account.id),
    range,
  };
  const scored = scoreDestinations(await destinationMetricRows(trx, scope));
  const channels = await channelSummaries(trx, scope, accounts, scored);
  return SummarySchema.parse({
    ...range,
    totals: sumTotals(channels),
    channels,
    days: dayTotals(scored),
    topPosts: await topPosts(trx, workspaceId, scored, request.showPosts),
  });
}

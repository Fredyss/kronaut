import { storedDoc } from '@kronaut/compose';
import { encodePublicId } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { excerptOf, loadMains } from '../../../access/post-access/reads.ts';
import type { DayRange } from '../day-range.ts';
import { readFollowers } from '../follower-series.ts';
import { readAggregate } from './aggregate.ts';
import { type AccountFilter, accountRows, type SummaryScope } from './channels.ts';
import { decodeAggregate, type SummaryAggregate, type TopDestination } from './decode.ts';
import { type Summary, SummarySchema } from './schema.ts';
import { sumTotals, totalsOf } from './totals.ts';

async function channelSummaries(
  trx: TenantDb,
  scope: SummaryScope,
  accounts: readonly { readonly id: string; readonly provider: string }[],
  aggregate: SummaryAggregate,
) {
  const followers = await readFollowers(trx, scope.workspaceId, scope.accountIds, scope.range);
  return accounts.flatMap((account) => {
    const own = followers.get(account.id) ?? { followers: [], before: null };
    const total = totalsOf(
      aggregate.channelTotals.get(account.id),
      aggregate.channelSums.get(account.id) ?? {},
    );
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
  rows: readonly TopDestination[],
  showPosts: boolean,
) {
  if (rows.length === 0) return [];
  const mains = showPosts
    ? await loadMains(trx, workspaceId, [...new Set(rows.map((row) => row.postId))])
    : [];
  const excerpts = new Map(mains.map((main) => [main.post_id, excerptOf(storedDoc(main.doc))]));
  return rows.map((row) => ({
    postId: encodePublicId('post', row.postId),
    destinationId: encodePublicId('destination', row.id),
    channelId: encodePublicId('socialAccount', row.accountId),
    publishedAt: row.publishedAt.toISOString(),
    remoteUrl: showPosts ? row.remoteUrl : null,
    excerpt: showPosts ? (excerpts.get(row.postId) ?? '') : null,
    engagements: row.engagements,
    views: row.views,
    metrics: row.metrics,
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
    publishType: filter.publishType,
  };
  const aggregate = decodeAggregate(await readAggregate(trx, scope));
  const channels = await channelSummaries(trx, scope, accounts, aggregate);
  return SummarySchema.parse({
    ...range,
    totals: sumTotals(channels),
    channels,
    days: aggregate.days,
    topPosts: await topPosts(trx, workspaceId, aggregate.top, request.showPosts),
  });
}

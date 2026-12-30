import { storedDoc } from '@kronaut/compose';
import { encodePublicId } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { excerptOf } from '../../../access/post-access/reads.ts';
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

async function publishedExcerpts(
  trx: TenantDb,
  workspaceId: string,
  destinationIds: readonly string[],
): Promise<Map<string, string>> {
  const mains = await trx
    .selectFrom('post_destinations as d')
    .innerJoin('variant_items as i', (join) =>
      join
        .onRef('i.workspace_id', '=', 'd.workspace_id')
        .onRef('i.variant_id', '=', 'd.variant_id'),
    )
    .select(['d.id', 'i.doc'])
    .where('d.workspace_id', '=', workspaceId)
    .where('d.id', 'in', destinationIds)
    .where('i.role', '=', 'main')
    .execute();
  return new Map(mains.map((main) => [main.id, excerptOf(storedDoc(main.doc))]));
}

async function topPosts(
  trx: TenantDb,
  workspaceId: string,
  rows: readonly TopDestination[],
  showPosts: boolean,
) {
  if (rows.length === 0) return [];
  const excerpts = showPosts
    ? await publishedExcerpts(
        trx,
        workspaceId,
        rows.map((row) => row.id),
      )
    : new Map<string, string>();
  return rows.map((row) => ({
    postId: encodePublicId('post', row.postId),
    destinationId: encodePublicId('destination', row.id),
    channelId: encodePublicId('socialAccount', row.accountId),
    publishedAt: row.publishedAt.toISOString(),
    remoteUrl: showPosts ? row.remoteUrl : null,
    excerpt: showPosts ? (excerpts.get(row.id) ?? '') : null,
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

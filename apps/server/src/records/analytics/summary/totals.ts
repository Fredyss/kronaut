import { encodePublicId, POST_METRICS, type PostMetric } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { readFollowers } from '../follower-series.ts';
import { storedValue } from '../store.ts';
import type { SummaryScope } from './channels.ts';
import { channelMetricSums, channelTotals } from './posts.ts';
import type { SumsDto, TotalsDto } from './schema.ts';

function plus(sum: number | null, value: number | null): number | null {
  return value === null ? sum : (sum ?? 0) + value;
}

export function sumTotals(parts: readonly TotalsDto[]): TotalsDto {
  const metrics: Partial<Record<PostMetric, number | null>> = {};
  const viewedParts = parts.flatMap((part) => (part.viewed === null ? [] : [part.viewed]));
  const viewed =
    viewedParts.length === 0
      ? null
      : {
          engagements: viewedParts.reduce((sum, part) => sum + part.engagements, 0),
          views: viewedParts.reduce((sum, part) => sum + part.views, 0),
        };
  let engagements: number | null = null;
  let destinations = 0;
  for (const part of parts) {
    destinations += part.destinations;
    engagements = plus(engagements, part.engagements);
    for (const metric of POST_METRICS) {
      const value = part.metrics[metric];
      if (value !== undefined) metrics[metric] = plus(metrics[metric] ?? null, value);
    }
  }
  return { destinations, metrics, engagements, viewed };
}

type TotalRow = Awaited<ReturnType<typeof channelTotals>>[number];

function totalsOf(row: TotalRow | undefined, metrics: SumsDto): TotalsDto {
  const engagements = storedValue(row?.viewed_engagements ?? null);
  const views = storedValue(row?.viewed_views ?? null);
  return {
    destinations: Number(row?.destinations ?? 0),
    metrics,
    engagements: storedValue(row?.engagements ?? null),
    viewed: engagements === null || views === null ? null : { engagements, views },
  };
}

export async function channelSummaries(
  trx: TenantDb,
  scope: SummaryScope,
  accounts: readonly { readonly id: string; readonly provider: string }[],
) {
  const totals = new Map(
    (await channelTotals(trx, scope)).map((row) => [row.social_account_id, row]),
  );
  const sums = Map.groupBy(await channelMetricSums(trx, scope), (row) => row.social_account_id);
  const followers = await readFollowers(trx, scope.workspaceId, scope.accountIds, scope.range);
  return accounts.flatMap((account) => {
    const metrics = Object.fromEntries(
      (sums.get(account.id) ?? []).map((row) => [row.metric, storedValue(row.value)]),
    );
    const own = followers.get(account.id) ?? { followers: [], before: null };
    const total = totalsOf(totals.get(account.id), metrics);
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

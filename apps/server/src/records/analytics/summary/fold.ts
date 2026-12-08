import { ENGAGEMENT_METRICS, type PostMetric } from '@kronaut/core';
import { storedValue } from '../store.ts';
import type { DestinationMetricRow } from './posts.ts';
import { TOP_POSTS } from './schema.ts';

export interface ScoredDestination {
  readonly id: string;
  readonly post_id: string;
  readonly social_account_id: string;
  readonly published_at: Date;
  readonly remote_url: string | null;
  readonly metrics: ReadonlyMap<string, number | null>;
  readonly engagements: number | null;
  readonly views: number | null;
}

export interface ChannelTotal {
  readonly destinations: number;
  readonly engagements: number | null;
  readonly viewedEngagements: number | null;
  readonly viewedViews: number | null;
}

export interface DayTotal {
  readonly day: string;
  readonly destinations: number;
  readonly engagements: number | null;
  readonly views: number | null;
}

const ENGAGEMENT: ReadonlySet<string> = new Set(ENGAGEMENT_METRICS);

export function plus(sum: number | null, value: number | null): number | null {
  return value === null ? sum : (sum ?? 0) + value;
}

function score(id: string, rows: readonly DestinationMetricRow[]): ScoredDestination {
  const first = rows[0] as DestinationMetricRow;
  const metrics = new Map<string, number | null>();
  let engagements: number | null = null;
  for (const row of rows) {
    if (row.metric === null) continue;
    const value = storedValue(row.value);
    metrics.set(row.metric, value);
    if (ENGAGEMENT.has(row.metric)) engagements = plus(engagements, value);
  }
  return {
    id,
    post_id: first.post_id,
    social_account_id: first.social_account_id,
    published_at: first.published_at,
    remote_url: first.remote_url,
    metrics,
    engagements,
    views: metrics.get('views') ?? null,
  };
}

export function scoreDestinations(rows: readonly DestinationMetricRow[]): ScoredDestination[] {
  return [...Map.groupBy(rows, (row) => row.id)].map(([id, group]) => score(id, group));
}

export function channelTotals(scored: readonly ScoredDestination[]): Map<string, ChannelTotal> {
  const totals = new Map<string, ChannelTotal>();
  for (const dest of scored) {
    const prev = totals.get(dest.social_account_id);
    const viewed = dest.engagements !== null && dest.views !== null;
    totals.set(dest.social_account_id, {
      destinations: (prev?.destinations ?? 0) + 1,
      engagements: plus(prev?.engagements ?? null, dest.engagements),
      viewedEngagements: plus(prev?.viewedEngagements ?? null, viewed ? dest.engagements : null),
      viewedViews: plus(prev?.viewedViews ?? null, viewed ? dest.views : null),
    });
  }
  return totals;
}

export function channelMetricSums(
  scored: readonly ScoredDestination[],
): Map<string, Partial<Record<PostMetric, number | null>>> {
  const sums = new Map<string, Partial<Record<PostMetric, number | null>>>();
  for (const dest of scored) {
    const own = sums.get(dest.social_account_id) ?? {};
    for (const [metric, value] of dest.metrics) {
      const key = metric as PostMetric;
      own[key] = plus(own[key] ?? null, value);
    }
    sums.set(dest.social_account_id, own);
  }
  return sums;
}

export function dayTotals(scored: readonly ScoredDestination[]): DayTotal[] {
  const byDay = Map.groupBy(scored, (dest) => dest.published_at.toISOString().slice(0, 10));
  return [...byDay]
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([day, dests]) => ({
      day,
      destinations: dests.length,
      engagements: dests.reduce<number | null>((sum, dest) => plus(sum, dest.engagements), null),
      views: dests.reduce<number | null>((sum, dest) => plus(sum, dest.views), null),
    }));
}

function descNullsLast(a: number | null, b: number | null): number {
  if (a === b) return 0;
  if (a === null) return 1;
  if (b === null) return -1;
  return b - a;
}

export function topDestinations(scored: readonly ScoredDestination[]): ScoredDestination[] {
  return scored
    .filter((dest) => dest.engagements !== null || dest.views !== null)
    .sort(
      (a, b) =>
        descNullsLast(a.engagements, b.engagements) ||
        descNullsLast(a.views, b.views) ||
        (a.id < b.id ? -1 : 1),
    )
    .slice(0, TOP_POSTS);
}

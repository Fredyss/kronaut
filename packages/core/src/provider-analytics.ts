import type { RefreshInput } from './provider-contract.ts';
import { type ByKind, byKind, type ProviderError } from './provider-error.ts';

export interface ProviderAnalytics {
  readonly pullHours?: readonly number[];
  readonly followersEveryDays?: number;
  readonly purgeOnMissing?: boolean;
  readonly noDerivedMetrics?: boolean;
}

export const POST_METRICS = [
  'likes',
  'reposts',
  'replies',
  'quotes',
  'comments',
  'shares',
  'reactions',
  'bookmarks',
  'views',
  'reach',
  'saves',
  'link_clicks',
  'watch_ms',
  'avg_watch_ms',
] as const;
export type PostMetric = (typeof POST_METRICS)[number];

type WatchMetric = 'watch_ms' | 'avg_watch_ms';

// An average can't be added up, and YouTube forbids adding up its watch time over channel owners.
export const SUMMED_METRICS = POST_METRICS.filter(
  (metric): metric is Exclude<PostMetric, WatchMetric> =>
    metric !== 'watch_ms' && metric !== 'avg_watch_ms',
);

export type PostMetrics = Readonly<Partial<Record<PostMetric, number | null>>>;

export const ENGAGEMENT_METRICS = [
  'likes',
  'reposts',
  'replies',
  'quotes',
  'comments',
  'shares',
  'reactions',
  'bookmarks',
  'saves',
] as const satisfies readonly PostMetric[];

export interface AnalyticsInput<C> extends RefreshInput<C> {
  readonly remoteIds: readonly string[];
  readonly postTypes: Readonly<Record<string, string>>;
}

export interface AnalyticsResult {
  readonly posts: Readonly<Record<string, PostMetrics>>;
  readonly failed?: Readonly<Record<string, ProviderError>>;
  readonly apiVersion: string;
}

export type AccountMetricsInput<C> = RefreshInput<C>;

export interface AccountProfile {
  readonly displayName: string;
  readonly handle?: string;
  readonly profileUrl?: string;
}

export interface AccountMetrics {
  readonly followers: number | null;
  readonly apiVersion: string;
  readonly profile?: AccountProfile;
}

export function isCreditsDepleted(error: ProviderError | null): boolean {
  return error?.kind === 'permanent' && error.code === 'credits_depleted';
}

// An app out of credits fails every read until someone tops it up, so it must pause the channel, not end each post's pulls.
const STOPS_ANALYTICS: ByKind<boolean> = {
  rate_limited: () => true,
  auth_expired: () => true,
  auth_revoked: () => true,
  app_config: () => true,
  permanent: isCreditsDepleted,
  transient: () => false,
  ambiguous: () => false,
  duplicate: () => false,
};

export function stopsAnalytics(error: ProviderError): boolean {
  return byKind(error, STOPS_ANALYTICS);
}

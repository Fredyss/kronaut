import type { AnalyticsChannelMetricsResponse } from '@kronaut/sdk';
import { useNumberFormat } from '../../base/locale/format.ts';
import { m } from '../../base/locale/i18n.ts';
import type { Channel } from './queries.ts';

export type BestTimes = NonNullable<AnalyticsChannelMetricsResponse['bestTimes']>;
export type BestTime = BestTimes['times'][number];

// Without its insights a network can count nothing (Threads), and waiting for more posts won't change that; the Channels page offers to reconnect.
export function canCount(channel: Channel, { posts }: BestTimes): boolean {
  return posts > 0 || channel.insights || !channel.insightsAvailable;
}

export function useBasis(): (best: BestTimes, time: BestTime) => string {
  const number = useNumberFormat();
  return ({ measure }, { posts, ratio }) => {
    const inputs = { count: posts, ratio: number(ratio) };
    return measure === 'views' ? m.best_times_views(inputs) : m.best_times_engagements(inputs);
  };
}

export function noTimesText({ posts, postsNeeded }: BestTimes): string {
  return posts < postsNeeded
    ? m.best_times_missing({ posts, needed: postsNeeded })
    : m.best_times_none({ count: posts });
}

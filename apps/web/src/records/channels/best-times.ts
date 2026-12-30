import type { AnalyticsChannelMetricsResponse } from '@kronaut/sdk';
import { useNumberFormat } from '../../base/locale/format.ts';
import { m } from '../../base/locale/i18n.ts';

export type BestTimes = NonNullable<AnalyticsChannelMetricsResponse['bestTimes']>;
export type BestTime = BestTimes['times'][number];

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

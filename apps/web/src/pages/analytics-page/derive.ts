import type { AnalyticsSummaryResponse } from '@kronaut/sdk';
import { Temporal } from 'temporal-polyfill';
import type { RangeDays } from './search.ts';

export type Summary = AnalyticsSummaryResponse;
export type ChannelSummary = Summary['channels'][number];

export function rangeOf(days: RangeDays, today: Temporal.PlainDate) {
  return { from: today.subtract({ days: days - 1 }).toString(), to: today.toString() };
}

export function engagementRate(totals: Summary['totals']): number | null {
  const viewed = totals.viewed;
  if (viewed === null || viewed.views === 0) return null;
  return (viewed.engagements / viewed.views) * 100;
}

function counts(channel: ChannelSummary): number[] {
  return [channel.before, ...channel.followers].flatMap((point) =>
    point === null || point.value === null ? [] : [point.value],
  );
}

export function latestFollowers(channel: ChannelSummary): number | null {
  return counts(channel).at(-1) ?? null;
}

export function followerChange(channel: ChannelSummary): number | null {
  const known = counts(channel);
  const latest = known.at(-1);
  const baseline = known[0];
  if (latest === undefined || baseline === undefined) return null;
  return latest - baseline;
}

export function totalFollowerChange(channels: readonly ChannelSummary[]): number | null {
  const changes = channels.flatMap((channel) => {
    const change = followerChange(channel);
    return change === null ? [] : [change];
  });
  return changes.length === 0 ? null : changes.reduce((sum, change) => sum + change, 0);
}

export interface DayCount {
  readonly day: string;
  readonly destinations: number;
}

export function dailyCounts(summary: Pick<Summary, 'from' | 'to' | 'days'>): DayCount[] {
  const counts = new Map(summary.days.map((day) => [day.day, day.destinations]));
  const end = Temporal.PlainDate.from(summary.to);
  const result: DayCount[] = [];
  for (
    let day = Temporal.PlainDate.from(summary.from);
    Temporal.PlainDate.compare(day, end) <= 0;
    day = day.add({ days: 1 })
  ) {
    const key = day.toString();
    result.push({ day: key, destinations: counts.get(key) ?? 0 });
  }
  return result;
}

export function byEngagements(channels: readonly ChannelSummary[]): ChannelSummary[] {
  return [...channels].sort((a, b) => (b.engagements ?? -1) - (a.engagements ?? -1));
}

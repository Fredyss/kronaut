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

type Days = Pick<Summary, 'from' | 'to' | 'days'>;

function eachDay({ from, to }: Days): string[] {
  const end = Temporal.PlainDate.from(to);
  const result: string[] = [];
  for (
    let day = Temporal.PlainDate.from(from);
    Temporal.PlainDate.compare(day, end) <= 0;
    day = day.add({ days: 1 })
  ) {
    result.push(day.toString());
  }
  return result;
}

export function dailyCounts(summary: Days): DayCount[] {
  const counts = new Map(summary.days.map((day) => [day.day, day.destinations]));
  return eachDay(summary).map((day) => ({ day, destinations: counts.get(day) ?? 0 }));
}

export interface TrendPoint {
  readonly from: string;
  readonly to: string;
  readonly destinations: number;
  readonly views: number | null;
  readonly engagements: number | null;
}

const WEEK = 7;
const MOST_DAILY_POINTS = 31;

function sumReported(values: readonly (number | null)[]): number | null {
  const reported = values.filter((value) => value !== null);
  return reported.length === 0 ? null : reported.reduce((sum, value) => sum + value, 0);
}

export function trendOf(summary: Days): {
  readonly unit: 'day' | 'week';
  readonly points: readonly TrendPoint[];
} {
  const known = new Map(summary.days.map((day) => [day.day, day]));
  const days = eachDay(summary);
  const size = days.length > MOST_DAILY_POINTS ? WEEK : 1;
  const points: TrendPoint[] = [];
  for (let end = days.length; end > 0; end -= size) {
    const span = days.slice(Math.max(0, end - size), end);
    const rows = span.flatMap((day) => known.get(day) ?? []);
    points.unshift({
      from: span[0] ?? summary.from,
      to: span.at(-1) ?? summary.to,
      destinations: rows.reduce((sum, row) => sum + row.destinations, 0),
      views: sumReported(rows.map((row) => row.views)),
      engagements: sumReported(rows.map((row) => row.engagements)),
    });
  }
  return { unit: size === 1 ? 'day' : 'week', points };
}

export function byEngagements(channels: readonly ChannelSummary[]): ChannelSummary[] {
  return [...channels].sort((a, b) => (b.engagements ?? -1) - (a.engagements ?? -1));
}

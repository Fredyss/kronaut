import { POST_METRICS } from '@kronaut/core';
import type { AggregateRow } from './aggregate.ts';
import type { TotalsDto, ValuesDto } from './schema.ts';

export interface ChannelTotal {
  readonly destinations: number;
  readonly engagements: number | null;
  readonly viewedEngagements: number | null;
  readonly viewedViews: number | null;
}

interface DayTotal {
  readonly day: string;
  readonly destinations: number;
  readonly engagements: number | null;
  readonly views: number | null;
}

export interface TopDestination {
  readonly id: string;
  readonly postId: string;
  readonly accountId: string;
  readonly publishedAt: Date;
  readonly remoteUrl: string | null;
  readonly engagements: number | null;
  readonly views: number | null;
  readonly metrics: ValuesDto;
}

export interface SummaryAggregate {
  readonly channelTotals: Map<string, ChannelTotal>;
  readonly channelSums: Map<string, TotalsDto['metrics']>;
  readonly days: DayTotal[];
  readonly top: TopDestination[];
}

function inMetricOrder(metrics: Readonly<Record<string, number | null>>): ValuesDto {
  return Object.fromEntries(
    POST_METRICS.flatMap((metric) =>
      Object.hasOwn(metrics, metric) ? [[metric, metrics[metric] ?? null]] : [],
    ),
  );
}

export function decodeAggregate(row: AggregateRow): SummaryAggregate {
  return {
    channelTotals: new Map(
      row.channels.map((channel) => [
        channel.a,
        {
          destinations: channel.n,
          engagements: channel.e,
          viewedEngagements: channel.ve,
          viewedViews: channel.vv,
        },
      ]),
    ),
    channelSums: new Map(row.channels.map((channel) => [channel.a, inMetricOrder(channel.m)])),
    days: row.days.map((day) => ({
      day: day.day,
      destinations: day.n,
      engagements: day.e,
      views: day.v,
    })),
    top: row.top.map((top) => ({
      id: top.id,
      postId: top.post,
      accountId: top.a,
      publishedAt: new Date(top.at),
      remoteUrl: top.url,
      engagements: top.e,
      views: top.v,
      metrics: inMetricOrder(top.m),
    })),
  };
}

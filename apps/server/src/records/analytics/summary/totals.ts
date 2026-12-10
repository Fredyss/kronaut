import { POST_METRICS, type PostMetric } from '@kronaut/core';
import type { ChannelTotal } from './decode.ts';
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

export function totalsOf(row: ChannelTotal | undefined, metrics: SumsDto): TotalsDto {
  const engagements = row?.viewedEngagements ?? null;
  const views = row?.viewedViews ?? null;
  return {
    destinations: row?.destinations ?? 0,
    metrics,
    engagements: row?.engagements ?? null,
    viewed: engagements === null || views === null ? null : { engagements, views },
  };
}

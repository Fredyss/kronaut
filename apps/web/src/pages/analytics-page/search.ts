import { brandParam } from '../../records/brands/search.ts';
import { groupParam } from '../../records/groups/search.ts';

export const RANGE_DAYS = [7, 30, 90] as const;
export type RangeDays = (typeof RANGE_DAYS)[number];
export const DEFAULT_RANGE: RangeDays = 30;

export interface AnalyticsSearch {
  readonly days?: RangeDays;
  readonly brand?: string;
  readonly group?: string;
}

function daysParam(value: unknown): RangeDays | undefined {
  const days = RANGE_DAYS.find((option) => String(option) === String(value));
  return days === undefined || days === DEFAULT_RANGE ? undefined : days;
}

export function analyticsSearch(search: Record<string, unknown>): AnalyticsSearch {
  const days = daysParam(search.days);
  const brand = brandParam(search.brand);
  const group = groupParam(search.group);
  return {
    ...(days === undefined ? {} : { days }),
    ...(brand === undefined ? {} : { brand }),
    ...(group === undefined ? {} : { group }),
  };
}

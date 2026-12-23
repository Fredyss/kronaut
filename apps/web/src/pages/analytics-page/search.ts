import { brandParam } from '../../records/brands/search.ts';
import { groupParam } from '../../records/groups/search.ts';

export const RANGE_DAYS = [7, 30, 90] as const;
export type RangeDays = (typeof RANGE_DAYS)[number];
export const DEFAULT_RANGE: RangeDays = 30;

export interface AnalyticsSearch {
  readonly days?: RangeDays;
  readonly brand?: string;
  readonly group?: string;
  readonly channel?: string;
  readonly type?: string;
}

const CHANNEL_ID = /^acct_[0-9a-hjkmnp-tv-z]{26}$/;
const PUBLISH_TYPE = /^[a-z0-9_]{1,40}$/;

function matching(value: unknown, pattern: RegExp): string | undefined {
  return typeof value === 'string' && pattern.test(value) ? value : undefined;
}

function daysParam(value: unknown): RangeDays | undefined {
  const days = RANGE_DAYS.find((option) => String(option) === String(value));
  return days === undefined || days === DEFAULT_RANGE ? undefined : days;
}

export function analyticsSearch(search: Record<string, unknown>): AnalyticsSearch {
  const days = daysParam(search.days);
  const brand = brandParam(search.brand);
  const group = groupParam(search.group);
  const channel = matching(search.channel, CHANNEL_ID);
  const type = matching(search.type, PUBLISH_TYPE);
  return {
    ...(days === undefined ? {} : { days }),
    ...(brand === undefined ? {} : { brand }),
    ...(group === undefined ? {} : { group }),
    ...(channel === undefined ? {} : { channel }),
    ...(type === undefined ? {} : { type }),
  };
}

export function isFiltered({ brand, group, channel, type }: AnalyticsSearch): boolean {
  return [brand, group, channel, type].some((value) => value !== undefined);
}

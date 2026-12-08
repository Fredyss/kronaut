import { Temporal } from 'temporal-polyfill';
import * as z from 'zod';
import { issueDetails } from '../../base/http/input.ts';
import { invalid } from '../../base/http/issues.ts';

export const DEFAULT_DAYS = 30;
export const MAX_DAYS = 366;

export const DayValue = z.object({
  day: z.iso.date(),
  value: z.number().int().nonnegative().nullable(),
});

const Range = z.strictObject({ from: z.iso.date().optional(), to: z.iso.date().optional() });

export interface DayRange {
  readonly from: string;
  readonly to: string;
}

export interface DayRangeQuery {
  readonly from?: string | undefined;
  readonly to?: string | undefined;
}

export function dayRange(query: DayRangeQuery, now: Temporal.Instant): DayRange {
  const present = Object.fromEntries(Object.entries(query).filter(([, v]) => v !== undefined));
  const parsed = Range.safeParse(present);
  if (!parsed.success) throw invalid(issueDetails('query', parsed.error));
  const to =
    parsed.data.to === undefined
      ? now.toZonedDateTimeISO('UTC').toPlainDate()
      : Temporal.PlainDate.from(parsed.data.to);
  const from =
    parsed.data.from === undefined
      ? to.subtract({ days: DEFAULT_DAYS })
      : Temporal.PlainDate.from(parsed.data.from);
  const days = from.until(to, { largestUnit: 'day' }).days + 1;
  if (days < 1) throw invalid([{ path: 'query.to', code: 'range_invalid' }]);
  if (days > MAX_DAYS) throw invalid([{ path: 'query.to', code: 'range_too_large' }]);
  return { from: from.toString(), to: to.toString() };
}

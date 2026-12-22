import { Temporal } from 'temporal-polyfill';
import * as z from 'zod';
import { issueDetails } from '../../../base/http/input.ts';
import { invalid } from '../../../base/http/issues.ts';

export const DRAFTS_DEFAULT_LIMIT = 50;
// A six-week grid that crosses a DST change is one hour longer than 42 × 24 hours.
const RANGE_MAX_MS = (42 * 24 + 1) * 60 * 60 * 1000;

export const ListQuery = z.object({
  from: z.string().optional(),
  to: z.string().optional(),
  unscheduled: z.string().optional(),
  waiting: z.string().optional(),
  limit: z.string().optional(),
  tag: z.string().optional(),
  brand: z.string().optional(),
  group: z.string().optional(),
});

const Instant = z.iso.datetime({ offset: true });

const RangeQuery = z.strictObject({
  from: Instant,
  to: Instant,
  waiting: z.literal('true').optional(),
  tag: z.string().optional(),
  brand: z.string().optional(),
  group: z.string().optional(),
});

const UnscheduledQuery = z.strictObject({
  unscheduled: z.literal('true'),
  limit: z
    .string()
    .regex(/^[0-9]{1,3}$/)
    .transform(Number)
    .pipe(z.number().int().min(1).max(100))
    .optional(),
  tag: z.string().optional(),
  brand: z.string().optional(),
  group: z.string().optional(),
});

interface Labels {
  readonly tag?: string;
  readonly brand?: string;
  readonly group?: string;
}

export interface RangeFilter {
  readonly kind: 'range';
  readonly from: Date;
  readonly to: Date;
  readonly waiting: boolean;
}

export type ListFilter =
  | (RangeFilter & Labels)
  | ({ readonly kind: 'unscheduled'; readonly limit: number } & Labels);

export function listFilter(query: z.output<typeof ListQuery>): ListFilter {
  const present = Object.fromEntries(Object.entries(query).filter(([, v]) => v !== undefined));
  const tag = {
    ...(query.tag === undefined ? {} : { tag: query.tag }),
    ...(query.brand === undefined ? {} : { brand: query.brand }),
    ...(query.group === undefined ? {} : { group: query.group }),
  };
  if ('unscheduled' in present) {
    const parsed = UnscheduledQuery.safeParse(present);
    if (!parsed.success) throw invalid(issueDetails('query', parsed.error));
    return { kind: 'unscheduled', limit: parsed.data.limit ?? DRAFTS_DEFAULT_LIMIT, ...tag };
  }
  const parsed = RangeQuery.safeParse(present);
  if (!parsed.success) throw invalid(issueDetails('query', parsed.error));
  const from = Temporal.Instant.from(parsed.data.from).epochMilliseconds;
  const to = Temporal.Instant.from(parsed.data.to).epochMilliseconds;
  if (to <= from) throw invalid([{ path: 'query.to', code: 'range_invalid' }]);
  if (to - from > RANGE_MAX_MS) throw invalid([{ path: 'query.to', code: 'range_too_large' }]);
  const waiting = parsed.data.waiting === 'true';
  return { kind: 'range', from: new Date(from), to: new Date(to), waiting, ...tag };
}

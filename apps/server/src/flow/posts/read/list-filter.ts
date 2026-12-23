import { Temporal } from 'temporal-polyfill';
import * as z from 'zod';
import { issueDetails } from '../../../base/http/input.ts';
import { invalid } from '../../../base/http/issues.ts';

export const LIST_DEFAULT_LIMIT = 50;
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

const Limit = z
  .string()
  .regex(/^[0-9]{1,3}$/)
  .transform(Number)
  .pipe(z.number().int().min(1).max(100))
  .optional();

const UnscheduledQuery = z.strictObject({
  unscheduled: z.literal('true'),
  limit: Limit,
  tag: z.string().optional(),
  brand: z.string().optional(),
  group: z.string().optional(),
});

const WaitingQuery = z.strictObject({
  waiting: z.enum(['true', 'for_me']),
  limit: Limit,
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

export interface WaitingFilter {
  readonly kind: 'waiting';
  readonly forMe: boolean;
  readonly limit: number;
}

export type ListFilter =
  | (RangeFilter & Labels)
  | (WaitingFilter & Labels)
  | ({ readonly kind: 'unscheduled'; readonly limit: number } & Labels);

function parsedQuery<T extends z.ZodType>(schema: T, present: object): z.output<T> {
  const parsed = schema.safeParse(present);
  if (!parsed.success) throw invalid(issueDetails('query', parsed.error));
  return parsed.data;
}

export function listFilter(query: z.output<typeof ListQuery>): ListFilter {
  const present = Object.fromEntries(Object.entries(query).filter(([, v]) => v !== undefined));
  const tag = {
    ...(query.tag === undefined ? {} : { tag: query.tag }),
    ...(query.brand === undefined ? {} : { brand: query.brand }),
    ...(query.group === undefined ? {} : { group: query.group }),
  };
  if ('unscheduled' in present) {
    const { limit = LIST_DEFAULT_LIMIT } = parsedQuery(UnscheduledQuery, present);
    return { kind: 'unscheduled', limit, ...tag };
  }
  if ('waiting' in present && !('from' in present || 'to' in present)) {
    const { waiting, limit = LIST_DEFAULT_LIMIT } = parsedQuery(WaitingQuery, present);
    return { kind: 'waiting', forMe: waiting === 'for_me', limit, ...tag };
  }
  const range = parsedQuery(RangeQuery, present);
  const from = Temporal.Instant.from(range.from).epochMilliseconds;
  const to = Temporal.Instant.from(range.to).epochMilliseconds;
  if (to <= from) throw invalid([{ path: 'query.to', code: 'range_invalid' }]);
  if (to - from > RANGE_MAX_MS) throw invalid([{ path: 'query.to', code: 'range_too_large' }]);
  const waiting = range.waiting === 'true';
  return { kind: 'range', from: new Date(from), to: new Date(to), waiting, ...tag };
}

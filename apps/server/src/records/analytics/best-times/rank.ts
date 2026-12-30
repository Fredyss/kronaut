import { Temporal } from 'temporal-polyfill';

export const POSTS_NEEDED = 20;
const POSTS_AT_A_TIME = 5;
const MAX_TIMES = 3;
const BETTER_BY = 1.2;

export const DAY_KINDS = ['weekdays', 'weekend'] as const;
type DayKind = (typeof DAY_KINDS)[number];
export const MEASURES = ['views', 'engagements'] as const;
type Measure = (typeof MEASURES)[number];

export interface MeasuredPost {
  readonly publishedAt: Temporal.Instant;
  readonly publishType: string;
  readonly views: number | null;
  readonly engagements: number | null;
}

export interface BestTime {
  readonly days: DayKind;
  readonly hour: number;
  readonly posts: number;
  readonly ratio: number;
  readonly nextAt: Temporal.Instant;
}

export interface Ranking {
  readonly measure: Measure;
  readonly posts: number;
  readonly times: readonly BestTime[];
}

interface Clock {
  readonly timezone: string;
  readonly now: Temporal.Instant;
}

interface Scored {
  readonly at: Temporal.Instant;
  readonly type: string;
  readonly value: number;
}

function median(values: readonly number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  const upper = sorted[middle] ?? 0;
  return sorted.length % 2 === 1 ? upper : ((sorted[middle - 1] ?? 0) + upper) / 2;
}

function measured(posts: readonly MeasuredPost[], measure: Measure): Scored[] {
  return posts.flatMap((post) => {
    const value = post[measure];
    return value === null ? [] : [{ at: post.publishedAt, type: post.publishType, value }];
  });
}

// A reel gets more views than an image whatever the hour, so each post counts against the usual number of its own type.
function againstUsual(posts: readonly Scored[]): Scored[] {
  return [...Map.groupBy(posts, (post) => post.type).values()].flatMap((group) => {
    const usual = median(group.map((post) => post.value));
    if (group.length < POSTS_AT_A_TIME || usual === 0) return [];
    return group.map((post) => ({ ...post, value: post.value / usual }));
  });
}

function dayKind(date: { readonly dayOfWeek: number }): DayKind {
  return date.dayOfWeek > 5 ? 'weekend' : 'weekdays';
}

function nextAt(days: DayKind, hour: number, { timezone, now }: Clock): Temporal.Instant {
  let date = now.toZonedDateTimeISO(timezone).toPlainDate();
  for (;;) {
    const at = date.toZonedDateTime({ timeZone: timezone, plainTime: { hour } });
    // A clock change can skip the hour on one day; the next fitting day has it.
    const fits = dayKind(date) === days && at.hour === hour;
    if (fits && Temporal.Instant.compare(at.toInstant(), now) > 0) return at.toInstant();
    date = date.add({ days: 1 });
  }
}

function ranked(posts: readonly Scored[], clock: Clock): BestTime[] {
  const groups = Map.groupBy(againstUsual(posts), ({ at }) => {
    const local = at.toZonedDateTimeISO(clock.timezone);
    return `${dayKind(local)} ${local.hour}`;
  });
  return DAY_KINDS.flatMap((days) =>
    Array.from({ length: 24 }, (_, hour) => {
      const values = (groups.get(`${days} ${hour}`) ?? []).map((post) => post.value);
      return { days, hour, posts: values.length, ratio: Math.round(median(values) * 10) / 10 };
    }),
  )
    .filter((time) => time.posts >= POSTS_AT_A_TIME && time.ratio >= BETTER_BY)
    .sort((a, b) => b.ratio - a.ratio || b.posts - a.posts)
    .slice(0, MAX_TIMES)
    .map((time) => ({ ...time, nextAt: nextAt(time.days, time.hour, clock) }));
}

export function rankTimes(posts: readonly MeasuredPost[], clock: Clock): Ranking {
  const byViews = measured(posts, 'views');
  const byEngagements = measured(posts, 'engagements');
  const useViews = byViews.length >= POSTS_NEEDED || byViews.length >= byEngagements.length;
  const chosen = useViews ? byViews : byEngagements;
  return {
    measure: useViews ? 'views' : 'engagements',
    posts: chosen.length,
    times: chosen.length < POSTS_NEEDED ? [] : ranked(chosen, clock),
  };
}

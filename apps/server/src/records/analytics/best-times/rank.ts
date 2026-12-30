import { Temporal } from 'temporal-polyfill';
import { chanceOf, median } from './chance.ts';

export const POSTS_NEEDED = 20;
const POSTS_AT_A_TIME = 5;
const MAX_TIMES = 3;
const BETTER_BY = 1.2;
// At most 1 channel in 20 gets a time when the hour makes no difference, shared among all the times compared.
const CHANCE = 0.05;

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
  readonly minute: number;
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

interface Slot {
  readonly days: DayKind;
  readonly hour: number;
  readonly minute: number;
}

function nextAt({ days, hour, minute }: Slot, { timezone, now }: Clock): Temporal.Instant {
  let date = now.toZonedDateTimeISO(timezone).toPlainDate();
  for (;;) {
    const at = date.toZonedDateTime({ timeZone: timezone, plainTime: { hour, minute } });
    // A clock change can skip the hour on one day; the next fitting day has it.
    const fits = dayKind(date) === days && at.hour === hour;
    if (fits && Temporal.Instant.compare(at.toInstant(), now) > 0) return at.toInstant();
    date = date.add({ days: 1 });
  }
}

interface Group extends Slot {
  readonly values: readonly number[];
  readonly rest: readonly number[];
}

function groupsOf(posts: readonly Scored[], timezone: string): Group[] {
  const placed = againstUsual(posts).map(({ at, value }) => {
    const local = at.toZonedDateTimeISO(timezone);
    const days = dayKind(local);
    return { days, hour: local.hour, minute: local.minute, value, key: `${days} ${local.hour}` };
  });
  return [...Map.groupBy(placed, ({ key }) => key)].flatMap(([key, group]) => {
    const [first] = group;
    if (first === undefined || group.length < POSTS_AT_A_TIME) return [];
    // The minute most of its posts went out at, in steps of five: posts of 18:55 don't speak for 18:00.
    const minute = Math.floor(median(group.map((post) => post.minute)) / 5) * 5;
    const rest = placed.filter((post) => post.key !== key);
    return [
      {
        days: first.days,
        hour: first.hour,
        minute,
        values: group.map(({ value }) => value),
        rest: rest.map(({ value }) => value),
      },
    ];
  });
}

function ranked(posts: readonly Scored[], clock: Clock): BestTime[] {
  const groups = groupsOf(posts, clock.timezone);
  return groups
    .filter(({ values, rest }) => chanceOf(values, rest) * groups.length <= CHANCE)
    .map(({ days, hour, minute, values }) => ({
      ...{ days, hour, minute, posts: values.length },
      exact: median(values),
    }))
    .filter(({ exact }) => exact >= BETTER_BY)
    .sort((a, b) => b.exact - a.exact || b.posts - a.posts)
    .slice(0, MAX_TIMES)
    .map(({ exact, ...time }) => ({
      ...time,
      ratio: Math.round(exact * 10) / 10,
      nextAt: nextAt(time, clock),
    }));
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

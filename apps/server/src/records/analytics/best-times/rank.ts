import { Temporal } from 'temporal-polyfill';
import { type DatedPost, leadOf, periodsOf, plainLead } from './lead.ts';

export const POSTS_NEEDED = 20;
const POSTS_AT_A_TIME = 5;
const MAX_TIMES = 3;
const BETTER_BY = 1.2;
// At most 1 channel in 20 gets a time when the hour makes no difference, shared among all the times compared.
const CHANCE = 0.05;
const FIRST_MONDAY = Temporal.PlainDate.from('2018-01-01');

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

interface Placed extends DatedPost, Slot {
  readonly key: string;
}

interface Group extends Slot {
  readonly posts: number;
  readonly chance: number;
  readonly plain: number;
  readonly ratio: () => number;
}

function placedIn(timezone: string): (post: Scored) => Placed {
  return ({ at, type, value }) => {
    const local = at.toZonedDateTimeISO(timezone);
    const { hour, minute, dayOfWeek } = local;
    const days = dayKind(local);
    const day = FIRST_MONDAY.until(local.toPlainDate()).days;
    return { type, value, days, hour, minute, dayOfWeek, day, key: `${days} ${hour}` };
  };
}

// The step of five minutes most of its posts went out in: posts of 18:55 don't speak for 18:00.
function usualMinute(posts: readonly Placed[]): number {
  const steps = Map.groupBy(posts, ({ minute }) => Math.floor(minute / 5) * 5);
  const [most] = [...steps].sort(([a, inA], [b, inB]) => inB.length - inA.length || a - b);
  return most?.[0] ?? 0;
}

function groupsOf(posts: readonly Scored[], timezone: string): Group[] {
  const placed = posts.map(placedIn(timezone));
  const periods = periodsOf(placed);
  const lead = leadOf(placed);
  return [...new Set(placed.map(({ key }) => key))].flatMap((key) => {
    // Only posts with others at another time in the same period say anything about the hour.
    const others = new Set(periods.filter((_, index) => placed[index]?.key !== key));
    const group = placed.filter(
      (post, index) => post.key === key && others.has(periods[index] ?? -1),
    );
    const [first] = group;
    if (first === undefined || group.length < POSTS_AT_A_TIME) return [];
    const atTime = placed.map((post) => post.key === key);
    const found = lead(atTime);
    if (found === null) return [];
    const { days, hour } = first;
    const plain = plainLead(placed, atTime);
    return [{ days, hour, minute: usualMinute(group), posts: group.length, plain, ...found }];
  });
}

function ranked(posts: readonly Scored[], clock: Clock): BestTime[] {
  const groups = groupsOf(posts, clock.timezone);
  return groups
    .filter(({ chance, plain }) => chance * groups.length <= CHANCE && plain >= BETTER_BY)
    .map((group) => ({ ...group, ratio: group.ratio() }))
    .filter(({ ratio }) => ratio >= BETTER_BY)
    .sort((a, b) => b.ratio - a.ratio || b.posts - a.posts)
    .slice(0, MAX_TIMES)
    .map(({ days, hour, minute, posts: count, ratio }) => ({
      ...{ days, hour, minute, posts: count },
      ratio: Math.round(ratio * 10) / 10,
      nextAt: nextAt({ days, hour, minute }, clock),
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

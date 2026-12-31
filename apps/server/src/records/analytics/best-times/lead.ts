import { basisOf, type Column, dot, indicators, sumsBy, without } from './adjust.ts';

export interface DatedPost {
  readonly type: string;
  readonly value: number;
  readonly dayOfWeek: number;
  readonly day: number;
}

export interface Lead {
  readonly chance: number;
  readonly ratio: () => number;
}

const MANY = 200;
// The four-week leads have to agree this much, more than three of them can reach together, so a campaign of a few weeks can't name a time.
const MONTHS_AGREE = 1.8;
// The weaker half of the weeks has to show the lead by itself (one-sided 0.05, and 0.02 with many posts), so a few good weeks can't name the hour most of their posts went out at.
const holdsInWeakWeeks = (posts: number) => (posts < MANY ? 1.64 : 2);
const LEAST_LEFT = 0.05;

function weeksOf(posts: readonly DatedPost[]): number[] {
  const weeks = posts.map(({ day }) => Math.floor(day / 7));
  const first = Math.min(...weeks);
  return weeks.map((week) => week - first);
}

// The more posts, the shorter the stretch they are compared within, so good weeks don't pass for a good hour.
export function periodsOf(posts: readonly DatedPost[]): number[] {
  const weeks = posts.length >= 120 ? 1 : posts.length >= 60 ? 2 : 4;
  return weeksOf(posts).map((week) => Math.floor(week / weeks));
}

function median(values: readonly number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  const upper = sorted[middle] ?? 0;
  return sorted.length % 2 === 1 ? upper : ((sorted[middle - 1] ?? 0) + upper) / 2;
}

const squares = (column: Column) => dot(column, column);

// Abramowitz and Stegun 7.1.26: the upper tail of the normal distribution, off by at most 1e-7.
function upperTail(z: number): number {
  if (z <= 0) return 1;
  const x = z / Math.SQRT2;
  const t = 1 / (1 + 0.3275911 * x);
  const terms = [0.254829592, -0.284496736, 1.421413741, -1.453152027, 1.061405429];
  const sum = terms.reduceRight((rest, term) => t * (term + rest), 0);
  return (sum * Math.exp(-x * x)) / 2;
}

// The posts of one day share its views. Which one went out first is left alone: with fixed hours every day that is the hour itself.
function crowding(posts: readonly DatedPost[]): Column {
  const total = Map.groupBy(posts, ({ day }) => day);
  return posts.map(({ day }) => Math.log(total.get(day)?.length ?? 1));
}

const times = (a: Column, b: Column): Column => a.map((value, index) => value * (b[index] ?? 0));

// A type or a weekday can do well for some months only, or a type on some weekdays only. Fewer posts can't tell that from the hour, so there each type has one trend.
function changes(posts: readonly DatedPost[]): Column[] {
  const weeks = weeksOf(posts);
  const types = posts.map(({ type }) => type);
  const days = posts.map(({ dayOfWeek }) => dayOfWeek);
  if (posts.length < MANY) return indicators(types).map((ofType) => times(ofType, weeks));
  const months = weeks.map((week) => Math.floor(week / 4));
  return [
    ...indicators(types.map((type, index) => `${type} ${months[index]}`)),
    ...indicators(types.map((type, index) => `${type} ${days[index]}`)),
    ...indicators(days.map((day, index) => `${day > 5} ${months[index]}`)),
    ...indicators(days).map((ofDay) => times(ofDay, weeks)),
  ];
}

function explained(posts: readonly DatedPost[]): Column[] {
  return basisOf([
    ...indicators(periodsOf(posts)),
    ...indicators(posts.map(({ dayOfWeek }) => dayOfWeek)),
    ...indicators(posts.map(({ type, dayOfWeek }) => `${type} ${dayOfWeek > 5}`)),
    ...changes(posts),
    crowding(posts),
  ]);
}

const mean = (values: Column) => values.reduce((sum, value) => sum + value, 0) / values.length;

// The lead over the other posts of the same type on weekdays, or at weekends, with nothing else taken out. An hour used only on days that have one other, weak hour looks good beside that one alone.
export function plainLead(posts: readonly DatedPost[], atTime: readonly boolean[]): number {
  const weekend = (posts[atTime.indexOf(true)]?.dayOfWeek ?? 0) > 5;
  const near = posts
    .map((post, index) => ({ ...post, own: atTime[index] === true }))
    .filter(({ dayOfWeek }) => dayOfWeek > 5 === weekend);
  const byType = [...Map.groupBy(near, ({ type }) => type).values()].flatMap((ofType) => {
    const logs = (own: boolean) =>
      ofType.filter((post) => post.own === own).map(({ value }) => Math.log1p(value));
    const [own, others] = [logs(true), logs(false)];
    if (own.length === 0 || others.length === 0) return [];
    // A type says as much as its smaller side allows.
    const weight = (own.length * others.length) / ofType.length;
    return [{ weight, lead: weight * (mean(own) - mean(others)) }];
  });
  const weights = byType.reduce((sum, { weight }) => sum + weight, 0);
  if (weights === 0) return 1;
  return Math.exp(byType.reduce((sum, { lead }) => sum + lead, 0) / weights);
}

// A post that flopped or took off counts only as a clearly weak or strong one.
function pulledIn(posts: readonly DatedPost[], basis: readonly Column[]): Column {
  let values: Column = posts.map(({ value }) => Math.log1p(value));
  let left = without(basis, values);
  for (let round = 0; round < 3; round++) {
    const middle = median(left);
    const reach = 2 * 1.4826 * median(left.map((value) => Math.abs(value - middle)));
    if (reach === 0) break;
    const over = left.map(
      (value) => value - Math.min(Math.max(value, middle - reach), middle + reach),
    );
    values = values.map((value, index) => value - (over[index] ?? 0));
    left = without(basis, values);
  }
  return values;
}

// Back from log(1 + n) to the numbers: what a typical post at the time got over what it would have got at another. Less than one counts as one, so 0 against 1 is no lead.
function timesMore(typical: number, lead: number): number {
  return Math.expm1(typical) / Math.max(1, Math.expm1(typical - lead));
}

// The half of the weeks whose typical post got the least.
function weakWeeks(posts: readonly DatedPost[], weeks: readonly number[]): ReadonlySet<number> {
  const levels = [...Map.groupBy(posts.keys(), (index) => weeks[index] ?? 0)].map(
    ([week, inside]) => ({ week, level: median(inside.map((index) => posts[index]?.value ?? 0)) }),
  );
  const weakest = levels.sort((a, b) => a.level - b.level);
  return new Set(weakest.slice(0, Math.ceil(weakest.length / 2)).map(({ week }) => week));
}

// How far the votes lean to one side, in units of their own scatter.
function agreement(votes: Column): number {
  const scatter = Math.sqrt(squares(votes));
  return scatter === 0 ? 0 : votes.reduce((sum, vote) => sum + vote, 0) / scatter;
}

// How much better the posts at a time did, and how often chance alone would show it.
// Least squares on the logarithm take out what the period, the day of the week, the type with its own trend and the other posts of the day explain. What is left has to favour the time week by week: a week has one vote, so neither one post nor posts that move together can carry it.
export function leadOf(posts: readonly DatedPost[]): (atTime: readonly boolean[]) => Lead | null {
  const weeks = weeksOf(posts);
  const months = weeks.map((week) => Math.floor(week / 4));
  const weak = weakWeeks(posts, weeks);
  const basis = explained(posts);
  const values = without(basis, pulledIn(posts, basis));
  return (atTime) => {
    const time = without(
      basis,
      atTime.map((inside) => (inside ? 1 : 0)),
    );
    const spread = squares(time);
    if (spread < 1e-6) return null;
    // The share of the weekly votes that the adjustment left; without it they would look steadier than they are.
    const taken = basis.map((part) => squares(sumsBy(weeks, part, time)));
    const left = 1 - taken.reduce((sum, value) => sum + value, 0) / spread;
    if (left < LEAST_LEFT) return null;
    const votes = sumsBy(weeks, time, values);
    const holds =
      agreement(sumsBy(months, time, values)) >= MONTHS_AGREE &&
      agreement(votes.filter((_, week) => weak.has(week))) >= holdsInWeakWeeks(posts.length);
    return {
      chance: holds ? upperTail(agreement(votes) * Math.sqrt(left)) : 1,
      // With the time itself explained, its good posts no longer look far off the rest and keep their full numbers.
      ratio: () => {
        const known = [...basis, time.map((value) => value / Math.sqrt(spread))];
        const pulled = pulledIn(posts, known);
        const own = pulled.filter((_, index) => atTime[index]);
        return timesMore(mean(own), dot(time, pulled) / spread);
      },
    };
  };
}

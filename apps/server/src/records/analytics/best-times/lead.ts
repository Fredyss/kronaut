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

// The four-week leads have to agree this much, more than three of them can reach together, so a campaign of a few weeks can't name a time.
const MONTHS_AGREE = 1.8;
const LEAST_LEFT = 0.05;

function weeksOf(posts: readonly DatedPost[]): number[] {
  const weeks = posts.map(({ day }) => Math.floor(day / 7));
  const first = Math.min(...weeks);
  return weeks.map((week) => week - first);
}

// The more posts, the shorter the stretch they are compared within, so good weeks don't pass for a good hour.
export function periodsOf(posts: readonly DatedPost[]): number[] {
  const weeks = posts.length >= 300 ? 1 : posts.length >= 150 ? 2 : 4;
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

// The posts of one day share its views: how many went out before a post that day, and how many in all.
function crowding(posts: readonly DatedPost[]): Column[] {
  const total = Map.groupBy(posts, ({ day }) => day);
  const nth = (post: DatedPost) => total.get(post.day)?.indexOf(post) ?? 0;
  return [
    posts.map((post) => Math.log1p(nth(post))),
    posts.map((post) => Math.log(total.get(post.day)?.length ?? 1)),
  ];
}

function explained(posts: readonly DatedPost[]): Column[] {
  const trend = weeksOf(posts);
  return basisOf([
    ...indicators(periodsOf(posts)),
    ...indicators(posts.map(({ dayOfWeek }) => dayOfWeek)),
    ...indicators(posts.map(({ type, dayOfWeek }) => `${type} ${dayOfWeek > 5}`)),
    ...indicators(posts.map(({ type }) => type)).map((ofType) =>
      ofType.map((inside, index) => inside * (trend[index] ?? 0)),
    ),
    ...crowding(posts),
  ]);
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

// How much better the posts at a time did, and how often chance alone would show it. `posts` are in the order they went out.
// Least squares on the logarithm take out what the period, the day of the week, the type with its own trend and the other posts of the day explain. What is left has to favour the time week by week: a week has one vote, so neither one post nor posts that move together can carry it.
export function leadOf(posts: readonly DatedPost[]): (atTime: readonly boolean[]) => Lead | null {
  const weeks = weeksOf(posts);
  const months = weeks.map((week) => Math.floor(week / 4));
  const basis = explained(posts);
  const values = without(basis, pulledIn(posts, basis));
  return (atTime) => {
    const time = without(
      basis,
      atTime.map((inside) => (inside ? 1 : 0)),
    );
    const spread = squares(time);
    if (spread < 1e-6) return null;
    const lead = dot(time, values);
    // The share of the weekly votes that the adjustment left; without it they would look steadier than they are.
    const taken = basis.map((part) => squares(sumsBy(weeks, part, time)));
    const left = 1 - taken.reduce((sum, value) => sum + value, 0) / spread;
    const byWeek = squares(sumsBy(weeks, time, values));
    const byMonth = squares(sumsBy(months, time, values));
    if (left < LEAST_LEFT || byWeek === 0 || byMonth === 0) return null;
    const agree = lead / Math.sqrt(byMonth) >= MONTHS_AGREE;
    return {
      chance: agree ? upperTail(lead / Math.sqrt(byWeek / left)) : 1,
      // With the time itself explained, its good posts no longer look far off the rest and keep their full numbers.
      ratio: () => {
        const known = [...basis, time.map((value) => value / Math.sqrt(spread))];
        return Math.exp(dot(time, pulledIn(posts, known)) / spread);
      },
    };
  };
}

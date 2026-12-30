import { Temporal } from 'temporal-polyfill';
import { describe, expect, it } from 'vitest';
import { chanceOf } from './chance.ts';
import { type MeasuredPost, rankTimes } from './rank.ts';

const CHANNELS = 400;
const HOURS = [9, 12, 15, 18];
const GOOD_HOUR = 18;
const NOW = Temporal.Instant.from('2026-12-30T12:00:00Z');
const FIRST = NOW.subtract({ hours: 24 * 180 })
  .toZonedDateTimeISO('UTC')
  .toPlainDate();

function seeded(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 48_271) % 2_147_483_647;
    return state / 2_147_483_647;
  };
}

interface Model {
  readonly posts: number;
  readonly spread: number;
  readonly effect: number;
  readonly hours?: readonly number[];
  readonly reelShare?: number;
}

const MOSTLY_ONE_HOUR = [9, 12, 15, 18, 18, 18, 18];

function channel(model: Model, random: () => number): MeasuredPost[] {
  const { posts, spread, effect, hours = HOURS, reelShare = 0 } = model;
  return Array.from({ length: posts }, () => {
    const hour = hours[Math.floor(random() * hours.length)] ?? GOOD_HOUR;
    const normal = Math.sqrt(-2 * Math.log(random())) * Math.cos(2 * Math.PI * random());
    const reel = random() < reelShare;
    const usual = (reel ? 20_000 : 1000) * Math.exp(spread * normal);
    const day = FIRST.add({ days: Math.floor(random() * 172) });
    return {
      publishedAt: day.toZonedDateTime({ timeZone: 'UTC', plainTime: { hour } }).toInstant(),
      publishType: reel ? 'reel' : 'post',
      views: Math.round(hour === GOOD_HOUR ? usual * effect : usual),
      engagements: null,
    };
  });
}

function shareWithTimes(model: Model): number {
  const random = seeded(527);
  const named = Array.from({ length: CHANNELS }, () =>
    rankTimes(channel(model, random), { timezone: 'UTC', now: NOW }),
  ).filter(({ times }) => times.length > 0);
  return named.length / CHANNELS;
}

describe('a time is not named by chance', () => {
  // 1 in 20 is the aim; 400 channels scatter around it by about 2 in 100.
  it.each([
    { posts: 24, spread: 0.4 },
    { posts: 24, spread: 0.7 },
    { posts: 60, spread: 0.7 },
    { posts: 180, spread: 0.7 },
    { posts: 180, spread: 1.1 },
    { posts: 60, spread: 0.7, hours: MOSTLY_ONE_HOUR },
    { posts: 60, spread: 0.7, reelShare: 0.3 },
    { posts: 180, spread: 0.7, reelShare: 0.3 },
  ])('in about 1 of 20 channels at most when the hour makes no difference: %o', (model) => {
    expect(shareWithTimes({ ...model, effect: 1 })).toBeLessThan(0.07);
  });

  it('finds an hour that really gets twice the views, once there are enough posts', () => {
    expect(shareWithTimes({ posts: 60, spread: 0.7, effect: 2 })).toBeGreaterThan(0.5);
    expect(shareWithTimes({ posts: 180, spread: 0.7, effect: 2 })).toBeGreaterThan(0.95);
  });

  it('finds it as well when most posts already go out at that hour', () => {
    const model = { spread: 0.7, effect: 2, hours: MOSTLY_ONE_HOUR };
    expect(shareWithTimes({ ...model, posts: 60 })).toBeGreaterThan(0.5);
  });
});

describe('chanceOf', () => {
  it('is small for a group above all others and large for one that is not', () => {
    const others = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    expect(chanceOf([{ group: [11, 12, 13, 14, 15], rest: others }])).toBeCloseTo(0.0013, 4);
    expect(chanceOf([{ group: [3, 5, 6, 8], rest: others }])).toBeGreaterThan(0.4);
    expect(chanceOf([{ group: [1, 1, 1], rest: [1, 1, 1] }])).toBe(1);
  });

  it('adds up over the post types, so two weak leads together count for more than one', () => {
    const lead = { group: [6, 7, 8], rest: [1, 2, 3, 4, 9] };
    expect(chanceOf([lead, lead])).toBeLessThan(chanceOf([lead]));
  });

  it('is never small without anything to compare with', () => {
    expect(chanceOf([{ group: [5, 6], rest: [] }])).toBe(1);
    expect(chanceOf([])).toBe(1);
  });
});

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
}

function channel({ posts, spread, effect }: Model, random: () => number): MeasuredPost[] {
  return Array.from({ length: posts }, () => {
    const hour = HOURS[Math.floor(random() * HOURS.length)] ?? GOOD_HOUR;
    const normal = Math.sqrt(-2 * Math.log(random())) * Math.cos(2 * Math.PI * random());
    const usual = 1000 * Math.exp(spread * normal);
    const day = FIRST.add({ days: Math.floor(random() * 172) });
    return {
      publishedAt: day.toZonedDateTime({ timeZone: 'UTC', plainTime: { hour } }).toInstant(),
      publishType: 'post',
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
  ])('in about 1 of 20 channels at most when the hour makes no difference: %o', (model) => {
    expect(shareWithTimes({ ...model, effect: 1 })).toBeLessThan(0.07);
  });

  it('finds an hour that really gets twice the views, once there are enough posts', () => {
    expect(shareWithTimes({ posts: 60, spread: 0.7, effect: 2 })).toBeGreaterThan(0.5);
    expect(shareWithTimes({ posts: 180, spread: 0.7, effect: 2 })).toBeGreaterThan(0.95);
  });
});

describe('chanceOf', () => {
  it('is small for a group above all others and large for one that is not', () => {
    const others = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    expect(chanceOf([11, 12, 13, 14, 15], others)).toBeCloseTo(0.0013, 4);
    expect(chanceOf([3, 5, 6, 8], others)).toBeGreaterThan(0.4);
    expect(chanceOf([1, 1, 1], [1, 1, 1])).toBe(1);
  });

  it('is never small without anything to compare with', () => {
    expect(chanceOf([5, 6], [])).toBe(1);
  });
});

import { describe, expect, it, vi } from 'vitest';
import {
  betterAt,
  betterEvenings,
  NO_BEST_HOUR,
  namedHours,
  OTHER_HOURS_LATER,
  SHARED_VIEWS,
  shareWithTimes,
} from './testing.ts';

// 1 in 20 is the aim; 120 channels scatter around it by about 2 in 100.
const channels = 120;
const LIMIT = 0.1;

vi.setConfig({ testTimeout: 60_000 });

describe('a channel whose hour makes no difference', () => {
  it.each(Object.entries(NO_BEST_HOUR))(
    'gets a time in about 1 of 20 cases at most: %s',
    (_, channel) => {
      for (const posts of [60, 150]) {
        const share = shareWithTimes(channel, { posts, channels });
        expect(share, `${posts} posts`).toBeLessThan(LIMIT);
      }
    },
  );

  it.each([
    'four good weeks, mostly at one hour',
    'a campaign of six weeks at one hour',
    'weekends that do well in the second half, mostly at one hour',
    'reels that do well on two weekdays, mostly at one hour',
  ])('gets a time as seldom with many posts: %s', (name) => {
    const share = shareWithTimes(NO_BEST_HOUR[name] ?? {}, { posts: 290, channels });
    expect(share).toBeLessThan(LIMIT);
  });

  it('gets one more often just below 200 posts when an effect comes and goes, a known limit', () => {
    const coming = NO_BEST_HOUR['weekends that do well in the second half, mostly at one hour'];
    expect(shareWithTimes(coming ?? {}, { posts: 199, channels })).toBeLessThan(0.18);
  });
});

describe('an hour that really does better', () => {
  it('is found once there are enough posts', () => {
    expect(shareWithTimes(betterEvenings(3), { posts: 60, channels })).toBeGreaterThan(0.25);
    expect(shareWithTimes(betterEvenings(2), { posts: 120, channels })).toBeGreaterThan(0.35);
    expect(shareWithTimes(betterEvenings(2), { posts: 200, channels })).toBeGreaterThan(0.6);
  });

  it.each([
    [18, [9, 18]],
    [9, [9, 13, 18]],
    [13, [9, 13, 18]],
    [18, [9, 13, 18]],
    [20, [8, 12, 16, 20]],
  ])('is the only one named: %i of the fixed hours %j', (best, slots) => {
    const named = namedHours(betterAt(best, 2, slots), { posts: 150, channels }).flat();
    expect(named.length).toBeGreaterThan(channels * 0.6);
    expect(new Set(named)).toEqual(new Set([best]));
  });

  it('is not one that only beats the bad hour of the same days', () => {
    const named = namedHours(OTHER_HOURS_LATER, { posts: 200, channels });
    expect(named.filter((hours) => hours.some((hour) => hour > 13)).length).toBeLessThan(
      channels * LIMIT,
    );
  });

  it.each(Object.entries(SHARED_VIEWS))('is the first or last of the day when %s', (_, channel) => {
    const best = namedHours(channel, { posts: 290, channels: 60 }).flatMap(([hour]) => hour ?? []);
    expect(best.length).toBeGreaterThan(30);
    const atEdge = best.filter((hour) => hour === 9 || hour === 18).length;
    expect(atEdge / best.length).toBeGreaterThan(0.9);
  });
});

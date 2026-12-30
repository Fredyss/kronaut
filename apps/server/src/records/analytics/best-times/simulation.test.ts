import { describe, expect, it, vi } from 'vitest';
import { BOOSTED_WEEKS, betterEvenings, NO_BEST_HOUR, shareWithTimes } from './testing.ts';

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

  it('gets one more often when the good weeks went out mostly at one hour, a known limit', () => {
    expect(shareWithTimes(BOOSTED_WEEKS, { posts: 60, channels })).toBeLessThan(LIMIT);
    expect(shareWithTimes(BOOSTED_WEEKS, { posts: 150, channels })).toBeLessThan(0.25);
  });
});

describe('an hour that really does better', () => {
  it('is found once there are enough posts', () => {
    expect(shareWithTimes(betterEvenings(3), { posts: 60, channels })).toBeGreaterThan(0.4);
    expect(shareWithTimes(betterEvenings(2), { posts: 120, channels })).toBeGreaterThan(0.5);
    expect(shareWithTimes(betterEvenings(2), { posts: 250, channels })).toBeGreaterThan(0.85);
  });
});

import { Temporal } from 'temporal-polyfill';
import { describe, expect, it } from 'vitest';
import { nextRead } from './schedule.ts';

const NOW = Temporal.Instant.from('2026-12-30T12:00:00Z');

function waits(ageHours: number, failures = 0, keepHours = 48): number {
  const publishedAt = NOW.subtract({ hours: ageHours });
  return nextRead({ publishedAt, keepHours }, NOW, failures).since(NOW).total('minutes');
}

describe('when a post is read next', () => {
  it.each([
    ['at once after it went live', 0, 60],
    ['until day 3', 71, 60],
    ['from day 3', 72, 360],
    ['until day 7', 167, 360],
    ['from day 7', 168, 720],
    ['on day 29', 29 * 24, 720],
  ])('%s', (_when, age, minutes) => {
    expect(waits(age)).toBe(minutes);
  });

  it('never waits more than a quarter of the time a comment may stay unseen', () => {
    expect(waits(29 * 24, 0, 8)).toBe(120);
    expect(waits(0, 0, 2)).toBe(30);
  });

  it('waits longer after each failure, up to 3 hours and never past the normal time', () => {
    expect([1, 2, 3, 4, 5, 6, 60].map((failures) => waits(200, failures))).toEqual([
      15, 30, 60, 120, 180, 180, 180,
    ]);
    expect([1, 2, 3, 4].map((failures) => waits(0, failures))).toEqual([15, 30, 60, 60]);
  });
});

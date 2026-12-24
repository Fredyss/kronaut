import { Temporal } from 'temporal-polyfill';
import { describe, expect, it, vi } from 'vitest';
import type { PostSummary } from '../../records/posts/queries.ts';
import { copyable, copyByDays, copyOf, copyToDay, copyToSlot } from './copy.ts';
import type { Entry } from './entry/entries.ts';

const clock = vi.hoisted(() => ({ now: '2026-10-01T10:00:00Z' }));

vi.mock('./time.ts', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./time.ts')>()),
  currentInstant: () => Temporal.Instant.from(clock.now),
}));

const TZ = 'Europe/Bratislava';

function entry(at: string, ...states: string[]): Entry {
  const local = Temporal.Instant.from(at).toZonedDateTimeISO(TZ);
  return {
    at,
    day: local.toPlainDate().toString(),
    hour: local.hour,
    destinations: states.map((state) => ({
      state: state.replace('live ', ''),
      publishedAt: state === 'published' || state.startsWith('live ') ? at : null,
    })),
  } as unknown as Entry;
}

const MONDAY = entry('2026-09-28T07:30:00Z', 'published');

describe('which posts offer a copy', () => {
  it.each([
    [['published'], true],
    [['published', 'canceled'], true],
    [['published', 'failed'], false],
    [['canceled'], false],
    [['live canceled'], true],
    [['live retry_wait'], false],
    [['publishing'], false],
  ])('%j: %s', (states, offered) => {
    expect(copyable('owner', entry('2026-09-28T07:30:00Z', ...states))).toBe(offered);
  });

  it.each([
    ['contributor', true],
    ['viewer', false],
    ['client', false],
  ])('for a %s: %s', (role, offered) => {
    expect(copyable(role, MONDAY)).toBe(offered);
  });
});

describe('the time a copy gets', () => {
  it('keeps the shown time on a later day, over a DST change too', () => {
    expect(copyToDay(MONDAY, '2026-10-02', TZ)).toBe('2026-10-02T09:30:00');
    expect(copyToDay(MONDAY, '2026-10-26', TZ)).toBe('2026-10-26T09:30:00');
  });

  it('takes the next full hour today once the time has passed', () => {
    expect(copyToDay(MONDAY, '2026-10-01', TZ)).toBe('2026-10-01T13:00:00');
  });

  it('refuses its own day and slot, and the past', () => {
    expect(copyToDay(MONDAY, '2026-09-28', TZ)).toBeNull();
    expect(copyToDay(MONDAY, '2026-09-30', TZ)).toBeNull();
    const justOut = entry('2026-10-01T10:45:00Z', 'published');
    expect(copyToSlot(justOut, '2026-10-01T12', TZ)).toBeNull();
    expect(copyToSlot(justOut, '2026-10-01T11', TZ)).toBeNull();
  });

  it('steps from an old post to today, or tomorrow when today has no hour left', () => {
    const old = entry('2026-09-14T17:30:00Z', 'published');
    expect(copyByDays(old, 1, TZ)).toBe('2026-10-01T19:30:00');
    expect(copyByDays(old, 7, TZ)).toBe('2026-10-01T19:30:00');
    expect(copyByDays(old, -1, TZ)).toBeNull();
    expect(copyByDays(MONDAY, 7, TZ)).toBe('2026-10-05T09:30:00');
    clock.now = '2026-10-01T21:30:00Z';
    try {
      expect(copyByDays(old, 1, TZ)).toBe('2026-10-02T19:30:00');
    } finally {
      clock.now = '2026-10-01T10:00:00Z';
    }
  });

  it('counts a minute that has begun as past', () => {
    const seconds = entry('2026-09-28T10:00:45Z', 'published');
    clock.now = '2026-10-01T10:00:20Z';
    try {
      expect(copyToDay(seconds, '2026-10-01', TZ)).toBe('2026-10-01T13:00:00');
      expect(copyToSlot(seconds, '2026-10-01T12', TZ)).toBeNull();
    } finally {
      clock.now = '2026-10-01T10:00:00Z';
    }
  });

  it('names the time that exists when the clock skips the shown one', () => {
    const night = entry('2026-09-28T00:30:00Z', 'published');
    expect(copyToDay(night, '2027-03-28', TZ)).toBe('2027-03-28T03:30:00');
  });

  it('keeps the minutes in an hour slot', () => {
    expect(copyToSlot(MONDAY, '2026-10-01T15', TZ)).toBe('2026-10-01T15:30:00');
  });

  it('hands the composer a minute and the zone', () => {
    const post = { id: 'post_1' } as PostSummary;
    expect(copyOf(post, '2026-10-02T09:30:12', TZ).slot).toEqual({
      at: '2026-10-02T09:30',
      tz: TZ,
    });
  });
});

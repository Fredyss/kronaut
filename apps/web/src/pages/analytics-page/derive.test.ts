import { Temporal } from 'temporal-polyfill';
import { describe, expect, it } from 'vitest';
import {
  byEngagements,
  type ChannelSummary,
  dailyCounts,
  engagementRate,
  followerChange,
  latestFollowers,
  rangeOf,
  totalFollowerChange,
  trendOf,
} from './derive.ts';
import { analyticsSearch, isFiltered } from './search.ts';

function channel(overrides: Partial<ChannelSummary>): ChannelSummary {
  return {
    channelId: 'sa_1',
    provider: 'mastodon',
    destinations: 0,
    metrics: {},
    engagements: null,
    viewed: null,
    followers: [],
    before: null,
    ...overrides,
  };
}

describe('the analytics range', () => {
  it('ends today and counts today as one of its days', () => {
    expect(rangeOf(7, Temporal.PlainDate.from('2027-03-01'))).toEqual({
      from: '2027-02-23',
      to: '2027-03-01',
    });
  });

  it('keeps only the offered lengths and drops the default from the URL', () => {
    expect(analyticsSearch({ days: '7' })).toEqual({ days: 7 });
    expect(analyticsSearch({ days: 30 })).toEqual({});
    expect(analyticsSearch({ days: '12' })).toEqual({});
  });

  it('keeps a well-formed channel and post type and drops anything else', () => {
    const channel = `acct_${'0'.repeat(26)}`;
    expect(analyticsSearch({ channel, type: 'reel' })).toEqual({ channel, type: 'reel' });
    expect(analyticsSearch({ channel: 'acct_1', type: 'Reel!' })).toEqual({});
    expect(isFiltered(analyticsSearch({ days: 7 }))).toBe(false);
    expect(isFiltered(analyticsSearch({ type: 'reel' }))).toBe(true);
  });
});

describe('the analytics figures', () => {
  it('rates engagements per view only when views were reported', () => {
    const totals = { destinations: 2, metrics: {}, engagements: 9 };
    expect(engagementRate({ ...totals, viewed: { engagements: 5, views: 200 } })).toBe(2.5);
    expect(engagementRate({ ...totals, viewed: null })).toBeNull();
    expect(engagementRate({ ...totals, viewed: { engagements: 0, views: 0 } })).toBeNull();
  });

  it('measures follower change from the count in effect at the start', () => {
    const before = { day: '2027-01-01', value: 100 };
    const later = { day: '2027-01-20', value: 130 };
    expect(followerChange(channel({ before, followers: [later] }))).toBe(30);
    expect(followerChange(channel({ before, followers: [] }))).toBe(0);
    const first = { day: '2027-01-05', value: 40 };
    expect(followerChange(channel({ followers: [first, later] }))).toBe(90);
    expect(followerChange(channel({}))).toBeNull();
  });

  it('skips days whose follower count was not reported', () => {
    const missing = (day: string) => ({ day, value: null });
    const first = { day: '2027-01-05', value: 40 };
    const later = { day: '2027-01-20', value: 130 };
    const gappy = channel({
      before: missing('2027-01-01'),
      followers: [first, later, missing('2027-01-30')],
    });
    expect(followerChange(gappy)).toBe(90);
    expect(latestFollowers(gappy)).toBe(130);
    expect(latestFollowers(channel({ followers: [missing('2027-01-02')] }))).toBeNull();
  });

  it('adds up only the channels whose change is known', () => {
    const known = channel({
      before: { day: '2027-01-01', value: 10 },
      followers: [{ day: '2027-01-02', value: 7 }],
    });
    expect(totalFollowerChange([known, channel({})])).toBe(-3);
    expect(totalFollowerChange([channel({})])).toBeNull();
  });

  it('lists every day of the range, with 0 where nothing was published', () => {
    const days = [{ day: '2027-01-02', destinations: 3, engagements: null, views: null }];
    expect(dailyCounts({ from: '2027-01-01', to: '2027-01-03', days })).toEqual([
      { day: '2027-01-01', destinations: 0 },
      { day: '2027-01-02', destinations: 3 },
      { day: '2027-01-03', destinations: 0 },
    ]);
  });

  it('ranks channels by engagements with unreported ones last', () => {
    const ranked = byEngagements([
      channel({ channelId: 'a', engagements: null }),
      channel({ channelId: 'b', engagements: 0 }),
      channel({ channelId: 'c', engagements: 12 }),
    ]);
    expect(ranked.map((row) => row.channelId)).toEqual(['c', 'b', 'a']);
  });
});

describe('the trend', () => {
  it('has a point per publish day and tells an unreported number from a day without posts', () => {
    const days = [
      { day: '2027-01-01', destinations: 2, engagements: 0, views: null },
      { day: '2027-01-03', destinations: 1, engagements: 4, views: 90 },
    ];
    const none = { destinations: 0, engagements: null, views: null };
    expect(trendOf({ from: '2027-01-01', to: '2027-01-03', days })).toEqual({
      unit: 'day',
      points: [
        { from: '2027-01-01', to: '2027-01-01', destinations: 2, engagements: 0, views: null },
        { from: '2027-01-02', to: '2027-01-02', ...none },
        { from: '2027-01-03', to: '2027-01-03', destinations: 1, engagements: 4, views: 90 },
      ],
    });
  });

  it('adds up weeks that end on the last day once the range is longer than a month', () => {
    const range = rangeOf(90, Temporal.PlainDate.from('2027-03-31'));
    const days = [
      { day: range.from, destinations: 1, engagements: 1, views: null },
      { day: '2027-03-25', destinations: 1, engagements: 2, views: null },
      { day: '2027-03-31', destinations: 1, engagements: null, views: 5 },
    ];
    const { unit, points } = trendOf({ ...range, days });
    expect(unit).toBe('week');
    expect(points).toHaveLength(13);
    expect(points[0]).toMatchObject({ from: '2027-01-01', to: '2027-01-06', engagements: 1 });
    expect(points.at(-1)).toEqual({
      from: '2027-03-25',
      to: '2027-03-31',
      destinations: 2,
      engagements: 2,
      views: 5,
    });
  });
});

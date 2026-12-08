import { describe, expect, it } from 'vitest';
import {
  channelMetricSums,
  channelTotals,
  dayTotals,
  scoreDestinations,
  topDestinations,
} from './fold.ts';
import type { DestinationMetricRow } from './posts.ts';
import { TOP_POSTS } from './schema.ts';

function row(
  id: string,
  metric: string | null,
  value: string | null,
  overrides: Partial<DestinationMetricRow> = {},
): DestinationMetricRow {
  return {
    id,
    post_id: `post_${id}`,
    social_account_id: 'acct_a',
    published_at: new Date('2027-02-10T12:00:00Z'),
    remote_url: null,
    metric,
    value,
    ...overrides,
  };
}

describe('folding destination metrics', () => {
  it('sums engagement metrics and keeps views apart, null when none reported', () => {
    const [scored, bare, viewsOnly] = scoreDestinations([
      row('d1', 'likes', '3'),
      row('d1', 'reposts', '2'),
      row('d1', 'views', '100'),
      row('d2', null, null),
      row('d3', 'views', '40'),
    ]);
    expect([scored?.engagements, scored?.views]).toEqual([5, 100]);
    expect([bare?.engagements, bare?.views]).toEqual([null, null]);
    expect([viewsOnly?.engagements, viewsOnly?.views]).toEqual([null, 40]);
  });

  it('counts viewed figures only from destinations that report both', () => {
    const scored = scoreDestinations([
      row('d1', 'likes', '5'),
      row('d1', 'views', '100'),
      row('d2', 'likes', '7'),
      row('d3', 'views', '50'),
      row('d4', null, null, { social_account_id: 'acct_b' }),
    ]);
    const totals = channelTotals(scored);
    expect(totals.get('acct_a')).toEqual({
      destinations: 3,
      engagements: 12,
      viewedEngagements: 5,
      viewedViews: 100,
    });
    expect(totals.get('acct_b')).toEqual({
      destinations: 1,
      engagements: null,
      viewedEngagements: null,
      viewedViews: null,
    });
  });

  it('sums each metric per channel, null when only nulls were stored', () => {
    const sums = channelMetricSums(
      scoreDestinations([
        row('d1', 'likes', '2'),
        row('d2', 'likes', '3'),
        row('d2', 'saves', null),
      ]),
    );
    expect(sums.get('acct_a')).toEqual({ likes: 5, saves: null });
  });

  it('groups by UTC publish day in order', () => {
    const days = dayTotals(
      scoreDestinations([
        row('d1', 'likes', '1', { published_at: new Date('2027-02-11T00:00:00Z') }),
        row('d2', null, null, { published_at: new Date('2027-02-10T23:59:59.999Z') }),
        row('d3', 'views', '9', { published_at: new Date('2027-02-10T01:00:00Z') }),
      ]),
    );
    expect(days).toEqual([
      { day: '2027-02-10', destinations: 2, engagements: null, views: 9 },
      { day: '2027-02-11', destinations: 1, engagements: 1, views: null },
    ]);
  });

  it('ranks by engagements, then views, then id, and leaves out unscored ones', () => {
    const top = topDestinations(
      scoreDestinations([
        row('d1', 'views', '500'),
        row('d2', 'likes', '4'),
        row('d3', 'likes', '4'),
        row('d3', 'views', '10'),
        row('d4', null, null),
        row('d5', 'likes', '9'),
      ]),
    );
    expect(top.map((dest) => dest.id)).toEqual(['d5', 'd3', 'd2', 'd1']);
  });

  it(`keeps at most ${TOP_POSTS}`, () => {
    const rows = Array.from({ length: TOP_POSTS + 3 }, (_, i) =>
      row(`d${String(i).padStart(2, '0')}`, 'likes', String(i)),
    );
    expect(topDestinations(scoreDestinations(rows))).toHaveLength(TOP_POSTS);
  });
});

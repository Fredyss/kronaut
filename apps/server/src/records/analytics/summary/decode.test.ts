import { describe, expect, it } from 'vitest';
import { decodeAggregate } from './decode.ts';

describe('decoding the summary aggregate', () => {
  it('gives the metrics in canonical order and keeps a key whose value is null', () => {
    const { channelSums, top } = decodeAggregate({
      channels: [
        { a: 'acct', n: 2, e: 5, ve: null, vv: null, m: { views: 9, saves: null, likes: 5 } },
      ],
      days: [],
      top: [
        {
          id: 'dest',
          post: 'post',
          a: 'acct',
          at: Date.UTC(2027, 1, 10, 12),
          url: null,
          e: 5,
          v: 9,
          m: { views: 9, likes: 5 },
        },
      ],
    });
    expect(JSON.stringify(channelSums.get('acct'))).toBe('{"likes":5,"views":9,"saves":null}');
    expect(JSON.stringify(top[0]?.metrics)).toBe('{"likes":5,"views":9}');
    expect(top[0]?.publishedAt.toISOString()).toBe('2027-02-10T12:00:00.000Z');
  });

  it('maps the channel and day figures and an empty metric object', () => {
    const decoded = decodeAggregate({
      channels: [{ a: 'acct', n: 1, e: null, ve: null, vv: null, m: {} }],
      days: [{ day: '2027-02-10', n: 1, e: null, v: 4 }],
      top: [],
    });
    expect(decoded.channelTotals.get('acct')).toEqual({
      destinations: 1,
      engagements: null,
      viewedEngagements: null,
      viewedViews: null,
    });
    expect(decoded.channelSums.get('acct')).toEqual({});
    expect(decoded.days).toEqual([
      { day: '2027-02-10', destinations: 1, engagements: null, views: 4 },
    ]);
  });

  it('gives empty maps and lists for an empty aggregate', () => {
    const decoded = decodeAggregate({ channels: [], days: [], top: [] });
    expect([decoded.channelTotals.size, decoded.channelSums.size]).toEqual([0, 0]);
    expect([decoded.days, decoded.top]).toEqual([[], []]);
  });
});

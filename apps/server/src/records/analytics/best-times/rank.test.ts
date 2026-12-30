import { Temporal } from 'temporal-polyfill';
import { describe, expect, it } from 'vitest';
import { type MeasuredPost, rankTimes } from './rank.ts';

const TZ = 'Europe/Bratislava';
// A Wednesday, 15:30 in Bratislava.
const NOW = Temporal.Instant.from('2026-12-30T14:30:00Z');
const MONDAY = Temporal.PlainDate.from('2026-10-05');

interface Batch {
  readonly count: number;
  readonly hour: number;
  readonly minute?: number;
  readonly weekend?: boolean;
  readonly type?: string;
  readonly views?: number | null;
  readonly engagements?: number | null;
}

function batch({
  count,
  hour,
  minute = 0,
  weekend = false,
  type = 'post',
  ...values
}: Batch): MeasuredPost[] {
  return Array.from({ length: count }, (_, week) => ({
    publishedAt: MONDAY.add({ days: 7 * week + (weekend ? 5 : week % 5) })
      .toZonedDateTime({ timeZone: TZ, plainTime: { hour, minute } })
      .toInstant(),
    publishType: type,
    views: values.views ?? null,
    engagements: values.engagements ?? null,
  }));
}

const rank = (...posts: MeasuredPost[][]) => rankTimes(posts.flat(), { timezone: TZ, now: NOW });

describe('rankTimes', () => {
  it('names a time that did better than the others, with its posts and the next chance', () => {
    const { times, ...rest } = rank(
      batch({ count: 12, hour: 9, views: 100 }),
      batch({ count: 8, hour: 18, views: 210 }),
    );
    expect(rest).toEqual({ measure: 'views', posts: 20 });
    expect(times).toEqual([
      {
        days: 'weekdays',
        hour: 18,
        minute: 0,
        posts: 8,
        ratio: 2.1,
        nextAt: Temporal.Instant.from('2026-12-30T17:00:00Z'),
      },
    ]);
  });

  it('suggests nothing from 19 posts, however clear they look, and says how many there are', () => {
    const few = rank(
      batch({ count: 12, hour: 9, views: 100 }),
      batch({ count: 7, hour: 18, views: 900 }),
    );
    expect(few).toEqual({ measure: 'views', posts: 19, times: [] });
  });

  it('leaves out a time with fewer than 5 posts', () => {
    const at = (count: number) =>
      rank(batch({ count: 20, hour: 9, views: 100 }), batch({ count, hour: 18, views: 900 })).times;
    expect(at(4)).toEqual([]);
    expect(at(5)).toHaveLength(1);
  });

  it('suggests nothing when no time stands out', () => {
    const even = batch({ count: 13, hour: 9, views: 100 });
    expect(rank(even, batch({ count: 9, hour: 18, views: 110 })).times).toEqual([]);
  });

  it('compares the exact ratio with the limit of 1.2, not the rounded one', () => {
    const even = batch({ count: 13, hour: 9, views: 100 });
    expect(rank(even, batch({ count: 9, hour: 18, views: 115 })).times).toEqual([]);
    expect(rank(even, batch({ count: 9, hour: 18, views: 120 })).times).toHaveLength(1);
  });

  it('names the minute its posts went out at, in steps of five', () => {
    const posts = [
      batch({ count: 13, hour: 9, views: 100 }),
      batch({ count: 9, hour: 18, minute: 57, views: 200 }),
    ];
    const [time] = rank(...posts).times;
    expect(time).toMatchObject({ hour: 18, minute: 55 });
    expect(time?.nextAt.toString()).toBe('2026-12-30T17:55:00Z');
  });

  it('is not misled by one post that took off', () => {
    const usual = batch({ count: 20, hour: 9, views: 100 });
    const [viral, ...rest] = batch({ count: 6, hour: 18, views: 100 });
    if (viral === undefined) throw new Error('no post');
    expect(rank(usual, rest, [{ ...viral, views: 1_000_000 }]).times).toEqual([]);
  });

  it('compares a post with its own type, so reels do not make their hour look good', () => {
    const images = batch({ count: 14, hour: 9, type: 'image', views: 100 });
    const reels = batch({ count: 10, hour: 18, type: 'reel', views: 5000 });
    expect(rank(images, reels).times).toEqual([]);
  });

  it('keeps weekdays and the weekend apart and gives at most three, best first', () => {
    const { times } = rank(
      batch({ count: 12, hour: 9, views: 100 }),
      batch({ count: 12, hour: 10, views: 100 }),
      batch({ count: 12, hour: 11, views: 100 }),
      batch({ count: 12, hour: 12, views: 100 }),
      batch({ count: 8, hour: 7, views: 150 }),
      batch({ count: 8, hour: 18, views: 200 }),
      batch({ count: 8, hour: 18, weekend: true, views: 300 }),
      batch({ count: 8, hour: 21, views: 130 }),
    );
    expect(times.map(({ days, hour, ratio }) => [days, hour, ratio])).toEqual([
      ['weekend', 18, 3],
      ['weekdays', 18, 2],
      ['weekdays', 7, 1.5],
    ]);
    expect(times[0]?.nextAt.toString()).toBe('2027-01-02T17:00:00Z');
    expect(times[2]?.nextAt.toString()).toBe('2026-12-31T06:00:00Z');
  });

  it('uses engagements on a network that reports no views', () => {
    const { measure, posts, times } = rank(
      batch({ count: 14, hour: 9, engagements: 10 }),
      batch({ count: 6, hour: 18, engagements: 20 }),
    );
    expect([measure, posts, times.length]).toEqual(['engagements', 20, 1]);
  });

  it('names an hour most posts already go out at, compared with the posts at other times', () => {
    const at = (evenings: number, mornings: number) =>
      rank(
        batch({ count: evenings, hour: 18, views: 300 }),
        batch({ count: mornings, hour: 9, views: 100 }),
      ).times.map(({ hour, posts, ratio }) => ({ hour, posts, ratio }));
    expect(at(12, 8)).toEqual([{ hour: 18, posts: 12, ratio: 3 }]);
    expect(at(10, 10)).toEqual([{ hour: 18, posts: 10, ratio: 3 }]);
  });

  it('needs 5 posts of the type at other times to compare with', () => {
    const against = (count: number) =>
      rank(batch({ count: 20, hour: 18, views: 300 }), batch({ count, hour: 9, views: 100 })).times;
    expect(against(4)).toEqual([]);
    expect(against(5)).toHaveLength(1);
  });

  it('names nothing when all posts went out at one time', () => {
    expect(rank(batch({ count: 25, hour: 18, views: 300 })).times).toEqual([]);
  });

  it('rests only on posts of a type that also went out at other times', () => {
    const { times } = rank(
      batch({ count: 14, hour: 9, type: 'image', views: 100 }),
      batch({ count: 6, hour: 18, type: 'image', views: 200 }),
      batch({ count: 9, hour: 18, minute: 50, type: 'reel', views: 5000 }),
    );
    expect(times).toMatchObject([{ hour: 18, minute: 0, posts: 6, ratio: 2 }]);
  });

  it('gives no ratio against other posts with a median of 0', () => {
    const quiet = batch({ count: 20, hour: 9, engagements: 0 });
    expect(rank(quiet, batch({ count: 5, hour: 18, engagements: 4 })).times).toEqual([]);
  });

  it('skips the day on which the clocks jump over the hour', () => {
    const posts = [
      batch({ count: 20, hour: 9, weekend: true, views: 100 }),
      batch({ count: 6, hour: 2, weekend: true, views: 300 }),
    ].flat();
    const now = Temporal.Instant.from('2027-03-27T12:00:00Z');
    const { times } = rankTimes(posts, { timezone: TZ, now });
    expect(times[0]?.nextAt.toString()).toBe('2027-04-03T00:00:00Z');
  });
});

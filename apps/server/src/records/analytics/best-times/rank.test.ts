import { Temporal } from 'temporal-polyfill';
import { describe, expect, it } from 'vitest';
import { type MeasuredPost, rankTimes } from './rank.ts';

const TZ = 'Europe/Bratislava';
// A Wednesday, 15:30 in Bratislava.
const NOW = Temporal.Instant.from('2026-12-30T14:30:00Z');
const MONDAY = Temporal.PlainDate.from('2026-07-06');

interface Weekly {
  readonly weeks: number;
  readonly hour: number;
  readonly minute?: number;
  readonly days?: readonly number[];
  readonly type?: string;
  readonly views?: number | null;
  readonly engagements?: number | null;
}

const WORKDAYS = [0, 1, 2, 3, 4];
const WEEKEND = [5, 6];

// One post a week. The day moves by the hour's own step, so no hour is tied to a day of the week, and the numbers wobble by up to 10%.
function weekly({ weeks, hour, minute = 0, days = WORKDAYS, type = 'post', ...values }: Weekly) {
  const wobble = (value: number | null | undefined, week: number) =>
    value === null || value === undefined ? null : value * (1 + (((week * 7 + hour) % 5) - 2) / 20);
  return Array.from({ length: weeks }, (_, week): MeasuredPost => {
    const day = days[(week * (1 + (hour % 4)) + hour) % days.length] ?? 0;
    return {
      publishedAt: MONDAY.add({ days: 7 * week + day })
        .toZonedDateTime({ timeZone: TZ, plainTime: { hour, minute } })
        .toInstant(),
      publishType: type,
      views: wobble(values.views, week),
      engagements: wobble(values.engagements, week),
    };
  });
}

const usual = (weeks: number, hours: readonly number[] = [8, 9, 10], views = 100) =>
  hours.flatMap((hour) => weekly({ weeks, hour, views }));

const rank = (...posts: MeasuredPost[][]) => rankTimes(posts.flat(), { timezone: TZ, now: NOW });

describe('rankTimes', () => {
  it('names a time that did better than the others, with its posts and the next chance', () => {
    const { times, ...rest } = rank(usual(20), weekly({ weeks: 20, hour: 18, views: 210 }));
    expect(rest).toEqual({ measure: 'views', posts: 80 });
    expect(times).toEqual([
      {
        days: 'weekdays',
        hour: 18,
        minute: 0,
        posts: 20,
        ratio: 2.1,
        nextAt: Temporal.Instant.from('2026-12-30T17:00:00Z'),
      },
    ]);
  });

  it('suggests nothing from 19 posts, however clear they look, and says how many there are', () => {
    const evenings = weekly({ weeks: 20, hour: 18, views: 900 });
    const from = (count: number) =>
      rank(
        [...weekly({ weeks: 20, hour: 9, views: 100 }), ...evenings].slice(
          20 - count / 2,
          20 + count / 2,
        ),
      );
    expect(from(18)).toMatchObject({ posts: 18, times: [] });
    expect(rank(weekly({ weeks: 10, hour: 9, views: 100 }), evenings.slice(0, 9))).toEqual({
      measure: 'views',
      posts: 19,
      times: [],
    });
    expect(from(40).times).toHaveLength(1);
  });

  it('leaves out a time with fewer than 5 posts', () => {
    const at = (posts: number) => {
      const evenings = weekly({ weeks: 20, hour: 18, views: 180 });
      return rank(usual(20), evenings.filter((_, week) => week % 5 < 2).slice(0, posts)).times;
    };
    expect(at(4)).toEqual([]);
    expect(at(8)).toMatchObject([{ hour: 18, posts: 8 }]);
  });

  it('suggests nothing when no time stands out', () => {
    expect(rank(usual(20), usual(20, [18], 110)).times).toEqual([]);
  });

  it('compares the exact ratio with the limit of 1.2, not the rounded one', () => {
    expect(rank(usual(20), usual(20, [18], 117)).times).toEqual([]);
    expect(rank(usual(20), usual(20, [18], 124)).times).toMatchObject([{ ratio: 1.2 }]);
  });

  it('names the minute most of its posts went out at, in steps of five', () => {
    const evenings = weekly({ weeks: 20, hour: 18, minute: 57, views: 200 });
    const [odd, ...rest] = evenings;
    if (odd === undefined) throw new Error('no post');
    const early = { ...odd, publishedAt: odd.publishedAt.subtract({ minutes: 50 }) };
    const [time] = rank(usual(20), [early, ...rest]).times;
    expect(time).toMatchObject({ hour: 18, minute: 55 });
    expect(time?.nextAt.toString()).toBe('2026-12-30T17:55:00Z');
  });

  it.each([
    [[9, 18], 300],
    [[9, 13, 18], 300],
    [[9, 13, 18], 130],
    [[8, 11, 14, 18], 200],
  ])('names the better one of the same hours every day: %j', (hours, views) => {
    const days = Array.from({ length: 24 * 7 }, (_, day) => day).filter((day) => day % 7 < 5);
    const posts = days.flatMap((day) =>
      hours.map((hour) => ({
        ...{ publishType: 'post', engagements: null },
        publishedAt: MONDAY.add({ days: day })
          .toZonedDateTime({ timeZone: TZ, plainTime: { hour } })
          .toInstant(),
        views: hour === 18 ? views : 100,
      })),
    );
    expect(rank(posts).times).toMatchObject([{ hour: 18, ratio: views / 100 }]);
  });

  it('finds the hour that nearly all posts of one type go out at', () => {
    const of = (type: string, hour: number, weeks: number, views: number) =>
      weekly({ weeks, hour, type, days: WORKDAYS, views: hour === 18 ? views * 1.5 : views });
    const reels = [18, 18, 18, 18].flatMap((hour) => of('reel', hour, 24, 1000));
    const images = [8, 9, 10, 11].flatMap((hour) => of('image', hour, 24, 100));
    const few = [...of('reel', 9, 12, 1000), ...of('image', 18, 12, 100)];
    expect(rank(reels, images, few).times).toMatchObject([{ hour: 18, ratio: 1.5 }]);
  });

  it('says how many times as much small numbers are', () => {
    const daily = (hour: number, engagements: number) =>
      weekly({ weeks: 20, hour, engagements }).map((post) => ({ ...post, engagements }));
    const at = (low: number, high: number) =>
      rank(daily(8, low), daily(9, low), daily(10, low), daily(18, high)).times;
    expect(at(1, 2)).toMatchObject([{ hour: 18, ratio: 2 }]);
    expect(at(1, 3)).toMatchObject([{ hour: 18, ratio: 3 }]);
    expect(at(0, 1)).toEqual([]);
  });

  it('needs about three months of posts, however many there are', () => {
    const daily = (weeks: number) =>
      WORKDAYS.flatMap((day) => [
        ...[8, 9, 10].flatMap((hour) => weekly({ weeks, hour, days: [day], views: 100 })),
        ...weekly({ weeks, hour: 18, days: [day], views: 500 }),
      ]);
    expect(rank(daily(12)).times).toEqual([]);
    expect(rank(daily(14)).times).toMatchObject([{ hour: 18 }]);
  });

  it('is not misled by one post that took off', () => {
    const [viral, ...rest] = usual(20, [18]);
    if (viral === undefined) throw new Error('no post');
    expect(rank(usual(20), rest, [{ ...viral, views: 1_000_000 }]).times).toEqual([]);
  });

  it('is not misled by one good month', () => {
    const evenings = usual(20, [18]).map((post, week) =>
      week >= 8 && week < 12 ? { ...post, views: 900 } : post,
    );
    expect(rank(usual(20), evenings).times).toEqual([]);
  });

  it('compares a post with its own type, so reels do not make their hour look good', () => {
    const images = [8, 9, 10].flatMap((hour) =>
      weekly({ weeks: 20, hour, type: 'image', views: 100 }),
    );
    const reels = weekly({ weeks: 20, hour: 18, type: 'reel', views: 5000 });
    expect(rank(images, reels).times).toEqual([]);
    expect(rank(images, reels, usual(20, [18], 200)).times).toEqual([]);
  });

  it('compares a post with others of its day, so a good weekday does not make its hour look good', () => {
    const monday = (post: MeasuredPost) =>
      post.publishedAt.toZonedDateTimeISO(TZ).dayOfWeek === 1 ? { ...post, views: 300 } : post;
    const mondays = weekly({ weeks: 20, hour: 18, days: [0], views: 300 });
    expect(rank(usual(20).map(monday), mondays).times).toEqual([]);
  });

  it('keeps weekdays and the weekend apart and gives at most three, best first', () => {
    const { times } = rank(
      usual(24, [8, 9, 10, 11, 12, 13]),
      usual(24, [7], 150),
      usual(24, [18], 200),
      usual(24, [21], 135),
      weekly({ weeks: 24, hour: 11, days: WEEKEND, views: 100 }),
      weekly({ weeks: 24, hour: 14, days: WEEKEND, views: 100 }),
      weekly({ weeks: 24, hour: 18, days: WEEKEND, views: 300 }),
    );
    const ratios = times.map(({ ratio }) => ratio);
    expect(times).toHaveLength(3);
    expect(ratios).toEqual([...ratios].sort((a, b) => b - a));
    expect(times[0]).toMatchObject({ days: 'weekend', hour: 18 });
    expect(times[0]?.nextAt.toString()).toBe('2027-01-02T17:00:00Z');
    const morning = times.find(({ hour }) => hour === 7);
    expect(morning?.nextAt.toString()).toBe('2026-12-31T06:00:00Z');
  });

  it('uses engagements on a network that reports no views', () => {
    const { measure, posts, times } = rank(
      weekly({ weeks: 20, hour: 9, engagements: 10 }),
      weekly({ weeks: 20, hour: 12, engagements: 10 }),
      weekly({ weeks: 20, hour: 18, engagements: 20 }),
    );
    expect([measure, posts, times.length]).toEqual(['engagements', 60, 1]);
  });

  it('names an hour most posts already go out at, compared with the posts at other times', () => {
    const { times } = rank(usual(20, [18], 300), usual(20, [18], 300), usual(20, [9]));
    expect(times).toMatchObject([{ hour: 18, posts: 40, ratio: 2.8 }]);
  });

  it('names nothing when all posts went out at one time', () => {
    expect(rank(usual(25, [18], 300)).times).toEqual([]);
  });

  it('rests only on posts of weeks that also have posts at other times', () => {
    const { times } = rank(usual(16), usual(24, [18], 200));
    expect(times).toMatchObject([{ hour: 18, posts: 16, ratio: 2 }]);
  });

  it('names nothing where nearly every post counts 0', () => {
    const quiet = [8, 9, 10].flatMap((hour) => weekly({ weeks: 20, hour, engagements: 0 }));
    const [one, ...rest] = weekly({ weeks: 20, hour: 18, engagements: 0 });
    if (one === undefined) throw new Error('no post');
    expect(rank(quiet, rest, [{ ...one, engagements: 4 }]).times).toEqual([]);
  });

  it('skips the day on which the clocks jump over the hour', () => {
    const weekend = (hour: number, views: number) =>
      weekly({ weeks: 20, hour, days: WEEKEND, views });
    const posts = [...weekend(9, 100), ...weekend(12, 100), ...weekend(2, 300)];
    const now = Temporal.Instant.from('2027-03-27T12:00:00Z');
    const { times } = rankTimes(posts, { timezone: TZ, now });
    expect(times[0]?.nextAt.toString()).toBe('2027-04-03T00:00:00Z');
  });
});

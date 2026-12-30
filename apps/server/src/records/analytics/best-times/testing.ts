import { Temporal } from 'temporal-polyfill';
import { type MeasuredPost, rankTimes } from './rank.ts';

const NOW = Temporal.Instant.from('2026-12-30T12:00:00Z');
const FIRST = Temporal.PlainDate.from('2026-06-25');
const DAYS = 180;
const GOOD_HOUR = 18;

type Random = () => number;

function seeded(seed: number): Random {
  let state = seed;
  return () => {
    state = (state * 48_271) % 2_147_483_647;
    return state / 2_147_483_647;
  };
}

const normal = (random: Random) =>
  Math.sqrt(-2 * Math.log(random())) * Math.cos(2 * Math.PI * random());

function pick(hours: readonly number[], random: Random): number {
  return hours[Math.floor(random() * hours.length)] ?? GOOD_HOUR;
}

interface Slot {
  readonly day: number;
  readonly dayOfWeek: number;
  readonly type: string;
  readonly hour: number;
  readonly earlier: number;
}

export interface Channel {
  readonly reels?: number;
  readonly hour?: (slot: Omit<Slot, 'hour' | 'earlier'>, random: Random) => number;
  readonly factor?: (slot: Slot, random: Random) => number;
  readonly spread?: number;
  readonly weekSpread?: number;
  readonly typical?: number;
  readonly bursts?: boolean;
}

const HOURS = [9, 12, 15, GOOD_HOUR];
const OTHERS = [9, 12, 15];
const growing = ({ day }: { readonly day: number }) => 10 ** (day / DAYS);
const boosted = (day: number) => [3, 9, 15, 21].includes(Math.floor(day / 7));
const weekend = ({ dayOfWeek }: { readonly dayOfWeek: number }) => dayOfWeek > 5;

// Nowhere here does the hour itself matter; something else does, or nothing.
export const NO_BEST_HOUR: Readonly<Record<string, Channel>> = {
  'nothing at all': {},
  'half the views at weekends': { factor: (slot) => (weekend(slot) ? 0.5 : 1) },
  'twice the views at weekends': { factor: (slot) => (weekend(slot) ? 2 : 1) },
  'one good weekday, with the hour tied to it': {
    factor: ({ dayOfWeek }) => (dayOfWeek === 2 ? 3 : 1),
    hour: ({ dayOfWeek }, random) => (dayOfWeek === 2 ? GOOD_HOUR : pick(OTHERS, random)),
  },
  'one good weekday, mostly at one hour': {
    factor: ({ dayOfWeek }) => (dayOfWeek === 2 ? 3 : 1),
    hour: ({ dayOfWeek }, random) =>
      dayOfWeek === 2 && random() < 0.8 ? GOOD_HOUR : pick(HOURS, random),
  },
  'growth to ten times the views': { factor: growing },
  'growth while the posts move to a new hour': {
    factor: growing,
    hour: ({ day }, random) => (random() < day / DAYS ? GOOD_HOUR : pick(OTHERS, random)),
  },
  'a fall while the posts move to a new hour': {
    factor: (slot) => 1 / growing(slot),
    hour: ({ day }, random) => (random() < day / DAYS ? 9 : GOOD_HOUR),
  },
  'a jump on the day the posts move to a new hour': {
    factor: ({ day }) => (day > 90 ? 4 : 1),
    hour: ({ day }, random) => (day > 90 ? GOOD_HOUR : pick(OTHERS, random)),
  },
  'reels with 20 times the views, mostly at one hour': {
    reels: 0.3,
    factor: ({ type }) => (type === 'reel' ? 20 : 1),
    hour: ({ type }, random) =>
      type === 'reel' && random() < 0.8 ? GOOD_HOUR : pick(HOURS, random),
  },
  'reels that do well only at weekends': {
    reels: 0.4,
    factor: (slot) => (slot.type === 'reel' && weekend(slot) ? 15 : 1),
  },
  'a campaign of three weeks at one hour': {
    factor: ({ day, hour }) => (day > 100 && day <= 121 && hour === GOOD_HOUR ? 6 : 1),
  },
  'a campaign of six weeks at one hour': {
    factor: ({ day, hour }) => (day > 100 && day <= 142 && hour === GOOD_HOUR ? 4 : 1),
  },
  'a few posts that take off': { factor: (_, random) => (random() < 0.03 ? 100 : 1) },
  'posts that flop': { spread: 0.4, factor: (_, random) => (random() < 0.1 ? 0 : 1) },
  'reels that take off when they move to a new hour': {
    reels: 0.4,
    factor: ({ type, day }) => (type === 'reel' && day > 90 ? 6 : 1),
    hour: ({ type, day }, random) =>
      type === 'reel' && day > 90 && random() < 0.8 ? GOOD_HOUR : pick(HOURS, random),
  },
  'posts that take views from later ones the same day': {
    factor: ({ earlier }) => 1 / (earlier + 1),
  },
  'very uneven views': { spread: 1.6 },
  'good and bad weeks': { weekSpread: 0.7 },
  'about four views a post': { typical: 4 },
  'about one view a post': { typical: 1 },
  'posts in short bursts': { bursts: true },
  'posts around the clock': { hour: (_, random) => Math.floor(random() * 24) },
  'two posting hours': { hour: (_, random) => pick([9, GOOD_HOUR], random) },
  'most posts at one hour': {
    hour: (_, random) => (random() < 0.7 ? GOOD_HOUR : pick(OTHERS, random)),
  },
};

// Only a comparison within a few days could tell these weeks from the hour, and most channels have too few posts for that.
export const BOOSTED_WEEKS: Channel = {
  factor: ({ day }) => (boosted(day) ? 4 : 1),
  hour: ({ day }, random) => (boosted(day) && random() < 0.6 ? GOOD_HOUR : pick(HOURS, random)),
};

export const betterEvenings = (factor: number): Channel => ({
  factor: ({ hour }) => (hour === GOOD_HOUR ? factor : 1),
});

function postsOf(channel: Channel, count: number, random: Random): MeasuredPost[] {
  const { reels = 0, spread = 0.7, weekSpread = 0, typical = 1000 } = channel;
  const hourOf = channel.hour ?? ((_, draw) => pick(HOURS, draw));
  const weeks = Array.from({ length: 27 }, () => Math.exp(weekSpread * normal(random)));
  const bursts = Array.from({ length: 8 }, () => Math.floor(random() * (DAYS - 4)));
  const slots = Array.from({ length: count }, () => {
    const day = channel.bursts
      ? pick(bursts, random) + Math.floor(random() * 4)
      : Math.floor(random() * DAYS);
    const { dayOfWeek } = FIRST.add({ days: day });
    const type = random() < reels ? 'reel' : 'post';
    return { day, dayOfWeek, type, hour: hourOf({ day, dayOfWeek, type }, random) };
  });
  return slots.map((slot) => {
    const { day, hour, type } = slot;
    const earlier = slots.filter((other) => other.day === day && other.hour < hour).length;
    const factor = channel.factor?.({ ...slot, earlier }, random) ?? 1;
    const views = typical * Math.exp(spread * normal(random)) * factor;
    const at = FIRST.add({ days: day }).toZonedDateTime({ timeZone: 'UTC', plainTime: { hour } });
    return {
      publishedAt: at.toInstant(),
      publishType: type,
      views: Math.round(views * (weeks[Math.floor(day / 7)] ?? 1)),
      engagements: null,
    };
  });
}

interface Sample {
  readonly posts: number;
  readonly channels: number;
}

export function shareWithTimes(channel: Channel, { posts, channels }: Sample): number {
  const random = seeded(527);
  const named = Array.from({ length: channels }, () =>
    rankTimes(postsOf(channel, posts, random), { timezone: 'UTC', now: NOW }),
  ).filter(({ times }) => times.length > 0);
  return named.length / channels;
}

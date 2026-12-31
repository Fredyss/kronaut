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
  readonly later: number;
}

export interface Channel {
  readonly reels?: number;
  readonly hour?: (slot: Omit<Slot, 'hour' | 'earlier' | 'later'>, random: Random) => number;
  readonly factor?: (slot: Slot, random: Random) => number;
  readonly spread?: number;
  readonly weekSpread?: number;
  readonly typical?: number;
  readonly bursts?: boolean;
  readonly slots?: readonly number[];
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
  'four good weeks, mostly at one hour': {
    factor: ({ day }) => (boosted(day) ? 4 : 1),
    hour: ({ day }, random) => (boosted(day) && random() < 0.6 ? GOOD_HOUR : pick(HOURS, random)),
  },
  'weekends that do well in the second half, mostly at one hour': {
    factor: (slot) => (weekend(slot) && slot.day > 90 ? 3 : 1),
    hour: (slot, random) =>
      weekend(slot) && slot.day > 90 && random() < 0.6 ? 9 : pick(HOURS, random),
  },
  'reels that do well on two weekdays, mostly at one hour': {
    reels: 0.5,
    factor: ({ type, dayOfWeek }) => (type === 'reel' && dayOfWeek < 3 ? 3 : 1),
    hour: ({ type, dayOfWeek }, random) =>
      type === 'reel' && dayOfWeek < 3 && random() < 0.6 ? GOOD_HOUR : pick(HOURS, random),
  },
  'two fixed hours a day': { slots: [9, 18] },
  'three fixed hours a day, weaker weekends': {
    slots: [9, 13, 18],
    factor: (slot) => (weekend(slot) ? 0.5 : 1),
  },
  'four fixed hours a day': { slots: [8, 12, 16, 20] },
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

// The posts of a day share its views, so its first or last hour really does get more.
export const SHARED_VIEWS: Readonly<Record<string, Channel>> = {
  'earlier posts take views from later ones': { factor: ({ earlier }) => 1 / (earlier + 1) },
  'each new post pushes the older ones down': { factor: ({ later }) => 1 / (later + 1) },
};

// Good hours, but two weaker ones on Thursday and Friday. The hour at 15 only beats the bad one it shares its days with.
export const OTHER_HOURS_LATER: Channel = {
  hour: ({ dayOfWeek }, random) =>
    pick(dayOfWeek === 4 || dayOfWeek === 5 ? [15, GOOD_HOUR] : [9, 12], random),
  factor: ({ hour }) => (hour < 13 ? 2 : hour === 15 ? 1 : 0.4),
};

export const betterEvenings = (factor: number): Channel => betterAt(GOOD_HOUR, factor);

export const betterAt = (best: number, factor: number, slots?: readonly number[]): Channel => ({
  factor: ({ hour }) => (hour === best ? factor : 1),
  ...(slots && { slots }),
});

const slotAt = (day: number, type: string, hour: number) => ({
  ...{ day, type, hour },
  dayOfWeek: FIRST.add({ days: day }).dayOfWeek,
});

// The same hours on every day that has posts at all.
function fixedSlots(slots: readonly number[], count: number, random: Random) {
  const share = count / (DAYS * slots.length);
  const days = Array.from({ length: DAYS }, (_, day) => day).filter(() => random() < share);
  return days.flatMap((day) => slots.map((hour) => slotAt(day, 'post', hour)));
}

function postsOf(channel: Channel, count: number, random: Random): MeasuredPost[] {
  const { reels = 0, spread = 0.7, weekSpread = 0, typical = 1000 } = channel;
  const hourOf = channel.hour ?? ((_, draw) => pick(HOURS, draw));
  const weeks = Array.from({ length: 27 }, () => Math.exp(weekSpread * normal(random)));
  const bursts = Array.from({ length: 8 }, () => Math.floor(random() * (DAYS - 4)));
  const random_ = Array.from({ length: channel.slots === undefined ? count : 0 }, () => {
    const day = channel.bursts
      ? pick(bursts, random) + Math.floor(random() * 4)
      : Math.floor(random() * DAYS);
    const { dayOfWeek } = FIRST.add({ days: day });
    const type = random() < reels ? 'reel' : 'post';
    return slotAt(day, type, hourOf({ day, dayOfWeek, type }, random));
  });
  const slots = channel.slots ? fixedSlots(channel.slots, count, random) : random_;
  return slots.map((slot) => {
    const { day, hour, type } = slot;
    const sameDay = slots.filter((other) => other.day === day);
    const earlier = sameDay.filter((other) => other.hour < hour).length;
    const later = sameDay.filter((other) => other.hour > hour).length;
    const factor = channel.factor?.({ ...slot, earlier, later }, random) ?? 1;
    const views = typical * Math.exp(spread * normal(random)) * factor;
    const local = FIRST.add({ days: day }).toZonedDateTime({
      timeZone: 'UTC',
      plainTime: { hour },
    });
    return {
      publishedAt: local.toInstant(),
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

// The hours named for each of the channels, best first.
export function namedHours(channel: Channel, { posts, channels }: Sample): number[][] {
  const random = seeded(527);
  return Array.from({ length: channels }, () =>
    rankTimes(postsOf(channel, posts, random), { timezone: 'UTC', now: NOW }).times.map(
      ({ hour }) => hour,
    ),
  );
}

export function shareWithTimes(channel: Channel, sample: Sample): number {
  return namedHours(channel, sample).filter((hours) => hours.length > 0).length / sample.channels;
}

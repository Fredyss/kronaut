import type { Temporal } from 'temporal-polyfill';

const READ_DAYS = 30;

const HOUR = 60;
// Until this many days after the post went live, it is read this often, in minutes.
const EVERY = [
  { untilDay: 3, minutes: HOUR },
  { untilDay: 7, minutes: 6 * HOUR },
] as const;
const LATER = 12 * HOUR;
const FIRST_RETRY = 15;
const LAST_RETRY = 3 * HOUR;

export interface Reading {
  readonly publishedAt: Temporal.Instant;
  readonly keepHours: number;
}

export function readSince(now: Temporal.Instant): Temporal.Instant {
  return now.subtract({ hours: READ_DAYS * 24 });
}

// Never more than a quarter of how long a comment may stay unseen, so a few failed reads don't empty it.
function normalMinutes({ publishedAt, keepHours }: Reading, now: Temporal.Instant): number {
  const age = now.since(publishedAt, { largestUnit: 'hours' }).total('hours');
  const minutes = EVERY.find(({ untilDay }) => age < untilDay * 24)?.minutes ?? LATER;
  return Math.min(minutes, (keepHours * HOUR) / 4);
}

export function nextRead(
  reading: Reading,
  now: Temporal.Instant,
  failures: number,
): Temporal.Instant {
  const normal = normalMinutes(reading, now);
  if (failures === 0) return now.add({ seconds: Math.round(normal * 60) });
  const retry = Math.min(FIRST_RETRY * 2 ** Math.min(failures - 1, 10), LAST_RETRY);
  return now.add({ seconds: Math.round(Math.min(retry, normal) * 60) });
}

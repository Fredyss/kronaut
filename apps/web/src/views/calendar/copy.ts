import { Temporal } from 'temporal-polyfill';
import type { SlotSearch } from '../../composer/compose/search.ts';
import { canDuplicate } from '../../records/posts/permissions.ts';
import type { PostSummary } from '../../records/posts/queries.ts';
import { type Entry, slotKey } from './entry/entries.ts';
import { slotLocal } from './move.ts';
import { currentInstant, openingHour } from './time.ts';

export interface Copy {
  readonly post: PostSummary;
  readonly slot: Required<SlotSearch>;
}

export function copyable(role: string, { destinations }: Entry): boolean {
  return (
    canDuplicate(role) &&
    destinations.some((d) => d.state === 'published' || d.publishedAt !== null) &&
    destinations.every((d) => d.state === 'published' || d.state === 'canceled')
  );
}

// The composer's time field has no seconds, so they are cut before the time is compared with now.
function minuteOf({ at }: Entry): Temporal.Instant {
  return Temporal.Instant.from(at).round({ smallestUnit: 'minute', roundingMode: 'trunc' });
}

export function copyToDay(entry: Entry, key: string, timeZone: string): string | null {
  if (key === entry.day) return null;
  const day = Temporal.PlainDate.from(key);
  const time = minuteOf(entry).toZonedDateTimeISO(timeZone).toPlainTime();
  const same = day.toZonedDateTime({ timeZone, plainTime: time });
  const now = currentInstant();
  if (Temporal.Instant.compare(same.toInstant(), now) > 0) {
    return same.toPlainDateTime().toString();
  }
  const hour = openingHour(day, timeZone, now);
  return hour === null ? null : day.toPlainDateTime({ hour }).toString();
}

// Most published posts are further back than one step, so a step forward lands on today at the earliest.
export function copyByDays(entry: Entry, days: number, timeZone: string): string | null {
  const day = Temporal.PlainDate.from(entry.day).add({ days });
  const now = currentInstant().toZonedDateTimeISO(timeZone).toPlainDate();
  if (days < 0 || Temporal.PlainDate.compare(day, now) > 0) {
    return copyToDay(entry, day.toString(), timeZone);
  }
  return (
    copyToDay(entry, now.toString(), timeZone) ??
    copyToDay(entry, now.add({ days: 1 }).toString(), timeZone)
  );
}

export function copyToSlot(entry: Entry, key: string, timeZone: string): string | null {
  if (key === slotKey(entry.day, entry.hour)) return null;
  const at = minuteOf(entry);
  const local = at.toZonedDateTimeISO(timeZone).toPlainDateTime().toString();
  return slotLocal({ scheduleLocal: local, scheduleTz: timeZone }, at.toString(), key, timeZone);
}

export function copyOf(post: PostSummary, local: string, tz: string): Copy {
  const at = Temporal.PlainDateTime.from(local).toString({ smallestUnit: 'minute' });
  return { post, slot: { at, tz } };
}

import { Temporal } from 'temporal-polyfill';
import { m } from '../../../base/locale/i18n.ts';
import type { PostSummary } from '../../../records/posts/queries.ts';
import { instantOf } from '../move.ts';

export type EntryDestination = PostSummary['destinations'][number];

export interface Entry {
  readonly id: string;
  readonly post: PostSummary;
  readonly destinations: readonly EntryDestination[];
  readonly at: string;
  readonly day: string;
  readonly hour: number;
}

export function slotKey(day: string, hour: number): string {
  return `${day}T${String(hour).padStart(2, '0')}`;
}

export function slotCompose(key: string, tz: string) {
  return { compose: 'new', at: `${key}:00`, tz } as const;
}

function askedTime(post: PostSummary): string | null {
  const { publishSummary, scheduleLocal, scheduleTz } = post;
  if (publishSummary !== 'in_review' || scheduleLocal === null || scheduleTz === null) return null;
  return instantOf({ scheduleLocal, scheduleTz });
}

function add<T>(groups: Map<string, T[]>, key: string, value: T): void {
  const group = groups.get(key);
  if (group === undefined) groups.set(key, [value]);
  else group.push(value);
}

function slotsOf(post: PostSummary): Map<string, EntryDestination[]> {
  const slots = new Map<string, EntryDestination[]>();
  for (const destination of post.destinations) {
    if (destination.scheduledAt !== null) add(slots, destination.scheduledAt, destination);
  }
  if (slots.size > 0) return slots;
  const asked = askedTime(post);
  if (asked === null) return slots;
  for (const destination of post.destinations) {
    if (destination.state === 'draft') add(slots, asked, destination);
  }
  return slots;
}

export function byDay(items: readonly PostSummary[], timeZone: string): Map<string, Entry[]> {
  const days = new Map<string, Entry[]>();
  for (const post of items) {
    for (const [at, destinations] of slotsOf(post)) {
      const local = Temporal.Instant.from(at).toZonedDateTimeISO(timeZone);
      const day = local.toPlainDate().toString();
      const id = destinations[0]?.id ?? post.id;
      add(days, day, { id, post, destinations, at, day, hour: local.hour });
    }
  }
  for (const list of days.values()) {
    list.sort(
      (a, b) => Date.parse(a.at) - Date.parse(b.at) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0),
    );
  }
  return days;
}

export function byHour(days: ReadonlyMap<string, readonly Entry[]>): Map<string, Entry[]> {
  const slots = new Map<string, Entry[]>();
  for (const entry of [...days.values()].flat()) add(slots, slotKey(entry.day, entry.hour), entry);
  return slots;
}

export function postText(post: PostSummary): string {
  if (post.excerpt !== '') return post.excerpt;
  return post.title ?? m.calendar_untitled();
}

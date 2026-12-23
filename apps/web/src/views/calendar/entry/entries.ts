import { Temporal } from 'temporal-polyfill';
import { m } from '../../../base/locale/i18n.ts';
import type { PostSummary } from '../../../records/posts/queries.ts';
import { instantOf } from '../move.ts';
import { collisions } from './collisions.ts';

export type EntryDestination = PostSummary['destinations'][number];

export interface Entry {
  readonly id: string;
  readonly post: PostSummary;
  readonly destinations: readonly EntryDestination[];
  readonly at: string;
  readonly day: string;
  readonly hour: number;
  readonly close: readonly EntryDestination[];
}

export function slotKey(day: string, hour: number): string {
  return `${day}T${String(hour).padStart(2, '0')}`;
}

export function slotCompose(key: string, tz: string) {
  return { compose: 'new', at: `${key}:00`, tz } as const;
}

function askedTime(post: PostSummary): string | null {
  const { scheduleLocal, scheduleTz } = post.approvalRequest ?? {};
  if (scheduleLocal == null || scheduleTz == null) return null;
  return instantOf({ scheduleLocal, scheduleTz });
}

function add<T>(groups: Map<string, T[]>, key: string, value: T): void {
  const group = groups.get(key);
  if (group === undefined) groups.set(key, [value]);
  else group.push(value);
}

function slotsOf(post: PostSummary): Map<string, EntryDestination[]> {
  const slots = new Map<string, EntryDestination[]>();
  const asked = askedTime(post);
  for (const destination of post.destinations) {
    const { scheduledAt, state } = destination;
    const at = scheduledAt ?? (state === 'draft' ? asked : null);
    if (at !== null) add(slots, Temporal.Instant.from(at).toString(), destination);
  }
  return slots;
}

export function byDay(items: readonly PostSummary[], timeZone: string): Map<string, Entry[]> {
  const days = new Map<string, Entry[]>();
  const placed = items.flatMap((post) =>
    [...slotsOf(post)].map(([at, destinations]) => ({ post, destinations, at })),
  );
  const close = collisions(placed);
  for (const entry of placed) {
    const local = Temporal.Instant.from(entry.at).toZonedDateTimeISO(timeZone);
    const day = local.toPlainDate().toString();
    const id = entry.destinations[0]?.id ?? entry.post.id;
    add(days, day, { ...entry, id, day, hour: local.hour, close: close.get(entry) ?? [] });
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

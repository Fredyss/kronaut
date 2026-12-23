import type { Entry, EntryDestination } from './entries.ts';

type State = EntryDestination['state'];
type Placed = Pick<Entry, 'post' | 'destinations' | 'at'>;

const CLOSE_MS = 30 * 60_000;

const PLANNED: ReadonlySet<State> = new Set(['draft', 'scheduled']);
const NEVER_OUT: ReadonlySet<State> = new Set(['failed', 'blocked', 'canceled']);

interface Slot<T> {
  readonly entry: T;
  readonly destination: EntryDestination;
  readonly at: number;
}

function slotsByAccount<T extends Placed>(entries: readonly T[]): Iterable<Slot<T>[]> {
  const slots = entries.flatMap((entry) =>
    entry.destinations
      .filter(({ state }) => !NEVER_OUT.has(state))
      .map((destination) => ({ entry, destination, at: Date.parse(entry.at) })),
  );
  return Map.groupBy(slots, ({ destination }) => destination.accountId).values();
}

function close<T extends Placed>(slot: Slot<T>, other: Slot<T> | undefined): boolean {
  if (other === undefined || other.entry.post.id === slot.entry.post.id) return false;
  return Math.abs(other.at - slot.at) < CLOSE_MS;
}

export function collisions<T extends Placed>(
  entries: readonly T[],
): ReadonlyMap<T, readonly EntryDestination[]> {
  const found = new Map<T, EntryDestination[]>();
  for (const slots of slotsByAccount(entries)) {
    slots.sort((a, b) => a.at - b.at);
    for (const [index, slot] of slots.entries()) {
      if (!PLANNED.has(slot.destination.state)) continue;
      if (!close(slot, slots[index - 1]) && !close(slot, slots[index + 1])) continue;
      found.set(slot.entry, [...(found.get(slot.entry) ?? []), slot.destination]);
    }
  }
  return found;
}

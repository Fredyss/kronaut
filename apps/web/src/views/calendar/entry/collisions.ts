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
      .filter(({ state, publishedAt }) => publishedAt !== null || !NEVER_OUT.has(state))
      .map((destination) => ({ entry, destination, at: Date.parse(entry.at) })),
  );
  return Map.groupBy(slots, ({ destination }) => destination.accountId).values();
}

// One post can use a channel twice with different publish types, so its own slots are skipped.
function crowded<T extends Placed>(slots: readonly Slot<T>[], index: number, step: 1 | -1) {
  const slot = slots[index];
  if (slot === undefined) return false;
  let at = index + step;
  while (slots[at]?.entry.post.id === slot.entry.post.id) at += step;
  const other = slots[at];
  return other !== undefined && Math.abs(other.at - slot.at) < CLOSE_MS;
}

export function collisions<T extends Placed>(
  entries: readonly T[],
): ReadonlyMap<T, readonly EntryDestination[]> {
  const found = new Map<T, EntryDestination[]>();
  for (const slots of slotsByAccount(entries)) {
    slots.sort((a, b) => a.at - b.at);
    for (const [index, slot] of slots.entries()) {
      const { state, publishedAt } = slot.destination;
      if (publishedAt !== null || !PLANNED.has(state)) continue;
      if (!crowded(slots, index, -1) && !crowded(slots, index, 1)) continue;
      found.set(slot.entry, [...(found.get(slot.entry) ?? []), slot.destination]);
    }
  }
  return found;
}

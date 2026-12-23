import { useState } from 'react';
import { Temporal } from 'temporal-polyfill';
import { type Copy, copyable, copyOf, copyToDay, copyToSlot } from './copy.ts';
import { type DragSource, isSlot } from './drag.ts';
import type { Entry } from './entry/entries.ts';

export function useCopier(role: string, timeZone: string) {
  const [copy, setCopy] = useState<Copy | null>(null);
  const offer = (entry: Entry, local: string) => setCopy(copyOf(entry.post, local, timeZone));
  return {
    copy,
    close: () => setCopy(null),
    allows: (entry: Entry) => copyable(role, entry),
    offerDays(entry: Entry, days: number): void {
      const day = Temporal.PlainDate.from(entry.day).add({ days }).toString();
      const local = copyToDay(entry, day, timeZone);
      if (local !== null) offer(entry, local);
    },
    source(entry: Entry): DragSource | null {
      if (!copyable(role, entry)) return null;
      return {
        effect: 'copy',
        landing: (key) => (isSlot(key) ? copyToSlot : copyToDay)(entry, key, timeZone),
        drop: (local) => offer(entry, local),
      };
    },
  };
}

import { useState } from 'react';
import type { ComposeStart } from '../use-compose-form.ts';
import { upcoming, useWhen, type WhenStart } from './when.ts';

// A copy made for a day of the calendar is a draft with no time of its own, so it takes the day's.
function startOf({ at, tz, opened }: ComposeStart): WhenStart | undefined {
  const start = opened?.form.when;
  if (start?.mode !== 'draft' || at === undefined || tz === undefined) return start;
  return upcoming(at, tz) === null ? start : { mode: 'instant', at, tz };
}

export function useOpenedWhen(from: ComposeStart, approvalRequested: boolean) {
  const { at, tz, opened } = from;
  const start = startOf(from);
  const picked = useWhen(start?.at ?? at, start?.tz ?? tz, start?.mode);
  const { mode, date, time } = picked;
  const [first] = useState({ mode, date, time });
  const whenChanged =
    opened !== undefined && (mode !== first.mode || date !== first.date || time !== first.time);
  const queueHidden = start?.mode === 'queue' && mode === 'queue' && approvalRequested;
  return { when: queueHidden ? { ...picked, mode: 'draft' as const } : picked, whenChanged };
}

import { toApiRequestError } from '@kronaut/sdk';
import { onlineManager } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { errorStatus, isAmbiguous } from '../api/errors.ts';
import { LIMIT_MS, LostAnswer, withinLimit } from '../api/lost-answer.ts';
import {
  entryOf,
  mayStillEndIt,
  put,
  SETTLED,
  type SessionChange,
  sessionWorks,
} from '../api/session-change.ts';

// Answers that can come before the server has looked at the session.
const SAYS_NOTHING = new Set<number | null>([401, 429]);

// Said once: leaving the page that says it settles it, unless the change can still end the session.
function leaveInterrupted(change: SessionChange): void {
  const entry = entryOf(change);
  if (entry?.phase !== 'interrupted') return;
  put(change, mayStillEndIt(entry) ? { ...entry, phase: 'lost' } : undefined);
}

export function useInterrupted(change: SessionChange): boolean {
  const [was] = useState(() => entryOf(change)?.phase === 'interrupted');
  useEffect(() => () => leaveInterrupted(change), [change]);
  return was;
}

export function codesAre(where: 'unsaved' | 'saved'): void {
  put('factor', where === 'saved' ? undefined : { phase: 'open', until: SETTLED });
}

// Apart from session-change.ts, because only the pages with a sign-in change need it, and that one is in the first load.
export async function trackChange<T>(change: SessionChange, send: () => Promise<T>): Promise<T> {
  // Nothing was sent, so nothing can be lost.
  if (!onlineManager.isOnline()) throw toApiRequestError(null, 0);
  const before = entryOf(change);
  const sentAt = Date.now();
  const until = sentAt + LIMIT_MS;
  put(change, { phase: 'open', until });
  try {
    const answer = await withinLimit(send());
    put(change);
    return answer;
  } catch (error) {
    if (isAmbiguous(error)) {
      put(change, { phase: 'lost', until });
      throw new LostAnswer();
    }
    put(change, before);
    if (!SAYS_NOTHING.has(errorStatus(error))) sessionWorks(sentAt);
    throw error;
  }
}

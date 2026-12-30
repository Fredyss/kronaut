import { toApiRequestError } from '@kronaut/sdk';
import { onlineManager } from '@tanstack/react-query';
import { errorStatus, isAmbiguous } from './errors.ts';

// A change of the password or of a second factor. Its answer carries the session's new cookie, so when the answer gets
// lost the next request is refused, and the sign-in page has to say what may have happened.
const CHANGES = ['factor', 'password'] as const;
export type SessionChange = (typeof CHANGES)[number];

// `open`: its answer is on its way, or its recovery codes aren't saved yet. `lost`: nobody knows whether it was made.
// `reloaded`: the page was loaded again before it was over. `interrupted`: the same, and the session still works.
interface Mark {
  readonly change: SessionChange;
  readonly phase: 'open' | 'lost' | 'reloaded' | 'interrupted';
}

const STORAGE_KEY = 'kronaut:open-session-change';
const LIMIT_MS = 60_000;
// Answers that can come before the server has looked at the session.
const SAYS_NOTHING = new Set<number | null>([401, 429]);

// Whether the server made the change is unknown.
export class LostAnswer extends Error {}

let mark: Mark | null = null;

// The tab's storage holds only what a reload would forget.
function put(next: Mark | null): void {
  mark = next;
  try {
    if (next === null || next.phase === 'interrupted') sessionStorage.removeItem(STORAGE_KEY);
    else sessionStorage.setItem(STORAGE_KEY, next.change);
  } catch {}
}

export function recallChange(): void {
  mark = null;
  try {
    const stored = sessionStorage.getItem(STORAGE_KEY);
    const change = CHANGES.find((known) => known === stored);
    if (change !== undefined) mark = { change, phase: 'reloaded' };
  } catch {}
}

// The session still works, so no lost answer held a new cookie.
export function sessionWorks(): void {
  if (mark?.phase === 'lost') put(null);
  if (mark?.phase === 'reloaded') put({ ...mark, phase: 'interrupted' });
}

// The change that may be why. The sign-in page tells the person, so nothing else has to.
export function sessionEnded(): SessionChange | null {
  if (mark === null || mark.phase === 'interrupted') return null;
  put({ ...mark, phase: 'lost' });
  return mark.change;
}

export function wasInterrupted(change: SessionChange): boolean {
  return mark?.phase === 'interrupted' && mark.change === change;
}

export function codesAre(where: 'unsaved' | 'saved'): void {
  put(where === 'saved' ? null : { change: 'factor', phase: 'open' });
}

// A request without an end would hold the page for good.
async function withinLimit<T>(answer: Promise<T>): Promise<T> {
  const limit = Promise.withResolvers<never>();
  const timer = setTimeout(() => limit.reject(new LostAnswer()), LIMIT_MS);
  try {
    return await Promise.race([answer, limit.promise]);
  } finally {
    clearTimeout(timer);
  }
}

export async function trackChange<T>(change: SessionChange, send: () => Promise<T>): Promise<T> {
  // Nothing was sent, so nothing can be lost.
  if (!onlineManager.isOnline()) throw toApiRequestError(null, 0);
  const before = mark;
  put({ change, phase: 'open' });
  try {
    const answer = await withinLimit(send());
    put(null);
    return answer;
  } catch (error) {
    if (isAmbiguous(error)) {
      put({ change, phase: 'lost' });
      throw new LostAnswer();
    }
    put(SAYS_NOTHING.has(errorStatus(error)) ? before : null);
    throw error;
  }
}

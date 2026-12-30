import { toApiRequestError } from '@kronaut/sdk';
import { onlineManager } from '@tanstack/react-query';
import { isAmbiguous, isUnauthenticated } from './errors.ts';

// A change of the password or of a second factor. Its answer carries the session's new cookie, so when the answer gets
// lost the next request is refused, and the sign-in page has to say what may have happened.
const CHANGES = ['factor', 'password'] as const;
export type SessionChange = (typeof CHANGES)[number];

const STORAGE_KEY = 'kronaut:lost-session-change';
const LIMIT_MS = 60_000;

// Whether the server made the change is unknown.
export class LostAnswer extends Error {}

let isOnItsWay = false;

// Kept for the tab, so that a reload in the middle of a change doesn't forget it.
export function lostChange(): SessionChange | null {
  try {
    const stored = sessionStorage.getItem(STORAGE_KEY);
    return CHANGES.find((change) => change === stored) ?? null;
  } catch {
    return null;
  }
}

function remember(change: SessionChange | null): void {
  try {
    if (change === null) sessionStorage.removeItem(STORAGE_KEY);
    else sessionStorage.setItem(STORAGE_KEY, change);
  } catch {}
}

// The session still works, so no lost answer held a new cookie.
export function sessionWorks(): void {
  if (!isOnItsWay) remember(null);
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
  const before = lostChange();
  remember(change);
  isOnItsWay = true;
  try {
    const answer = await withinLimit(send());
    remember(null);
    return answer;
  } catch (error) {
    if (isAmbiguous(error)) throw new LostAnswer();
    // Any other refusal needed a session that works.
    remember(isUnauthenticated(error) ? before : null);
    throw error;
  } finally {
    isOnItsWay = false;
  }
}

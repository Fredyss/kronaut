import { toApiRequestError } from '@kronaut/sdk';
import { onlineManager } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { errorStatus, isAmbiguous } from './errors.ts';

// A change of the password or of a second factor. Its answer carries the session's new cookie, so when the answer gets
// lost the next request is refused, and the sign-in page has to say what may have happened.
const CHANGES = ['factor', 'password'] as const;
export type SessionChange = (typeof CHANGES)[number];

// `open`: its answer is on its way, or its recovery codes aren't saved yet. `lost`: nobody knows whether it was made.
// `told`: the sign-in page has said so. `reloaded`: the page was loaded again before it was over. `interrupted`: the
// same, and the session worked afterwards, so a page has to say it.
type Phase = 'open' | 'lost' | 'told' | 'reloaded' | 'interrupted';

// Until then the server can still be working on it, so a session that works proves nothing yet.
interface Entry {
  readonly phase: Phase;
  readonly until: number;
}

const LIMIT_MS = 60_000;
const SETTLED = 0;
// Answers that can come before the server has looked at the session.
const SAYS_NOTHING = new Set<number | null>([401, 429]);

// Whether the server made the change is unknown.
export class LostAnswer extends Error {}

// One for each, because a password can change while recovery codes still wait to be saved.
const entries = new Map<SessionChange, Entry>();

const keyOf = (change: SessionChange) => `kronaut:open-change:${change}`;

// A reload would forget it, so the tab's storage holds it until a page has said it.
function put(change: SessionChange, entry?: Entry): void {
  if (entry === undefined) entries.delete(change);
  else entries.set(change, entry);
  try {
    if (entry === undefined || entry.phase === 'told') sessionStorage.removeItem(keyOf(change));
    else sessionStorage.setItem(keyOf(change), String(entry.until));
  } catch {}
}

export function recallChanges(): void {
  entries.clear();
  try {
    for (const change of CHANGES) {
      const until = sessionStorage.getItem(keyOf(change));
      if (until !== null) entries.set(change, { phase: 'reloaded', until: Number(until) });
    }
  } catch {}
}

// The session worked for a request sent at `askedAt`. Once no change can still be made, no lost answer held a new cookie.
export function sessionWorks(askedAt: number): void {
  for (const [change, { phase, until }] of [...entries]) {
    const isSettled = askedAt >= until;
    if (phase === 'reloaded' || phase === 'interrupted') {
      put(change, { phase: 'interrupted', until: isSettled ? SETTLED : until });
    } else if (phase !== 'open' && isSettled) put(change);
  }
}

const mayStillEndIt = ({ phase, until }: Entry) =>
  phase === 'lost' || (phase === 'interrupted' && until !== SETTLED);

// When the session has to be asked again, because its last answer came too early to settle a change.
export function settlesAt(): number | undefined {
  return [...entries.values()].find(mayStillEndIt)?.until;
}

// The changes that may be why, and what else a page has not said for good. The sign-in page says them all.
export function sessionEnded(): readonly SessionChange[] {
  const isWhy = [...entries.values()].some(
    ({ phase, until }) => phase !== 'interrupted' || until !== SETTLED,
  );
  const named = isWhy ? CHANGES.filter((change) => entries.has(change)) : [];
  forgetChanges();
  for (const change of named) put(change, { phase: 'told', until: Date.now() });
  return named;
}

// The next person at this browser has nothing to do with them.
export function forgetChanges(): void {
  for (const change of CHANGES) put(change);
}

// Said once: leaving the page that says it settles it, unless the change can still end the session.
function leaveInterrupted(change: SessionChange): void {
  const entry = entries.get(change);
  if (entry?.phase !== 'interrupted') return;
  put(change, mayStillEndIt(entry) ? { ...entry, phase: 'lost' } : undefined);
}

export function useInterrupted(change: SessionChange): boolean {
  const [was] = useState(() => entries.get(change)?.phase === 'interrupted');
  useEffect(() => () => leaveInterrupted(change), [change]);
  return was;
}

export function codesAre(where: 'unsaved' | 'saved'): void {
  put('factor', where === 'saved' ? undefined : { phase: 'open', until: SETTLED });
}

// A request without an end would hold the page for good.
export async function withinLimit<T>(answer: Promise<T>, limitMs = LIMIT_MS): Promise<T> {
  const limit = Promise.withResolvers<never>();
  const timer = setTimeout(() => limit.reject(new LostAnswer()), limitMs);
  try {
    return await Promise.race([answer, limit.promise]);
  } finally {
    clearTimeout(timer);
  }
}

export async function trackChange<T>(change: SessionChange, send: () => Promise<T>): Promise<T> {
  // Nothing was sent, so nothing can be lost.
  if (!onlineManager.isOnline()) throw toApiRequestError(null, 0);
  const before = entries.get(change);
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

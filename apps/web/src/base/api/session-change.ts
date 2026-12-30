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
// same, and the session still works.
type Phase = 'open' | 'lost' | 'told' | 'reloaded' | 'interrupted';

const LIMIT_MS = 60_000;
// Answers that can come before the server has looked at the session.
const SAYS_NOTHING = new Set<number | null>([401, 429]);

// Whether the server made the change is unknown.
export class LostAnswer extends Error {}

// One for each, because a password can change while recovery codes still wait to be saved. The last one is the newest.
const phases = new Map<SessionChange, Phase>();

const keyOf = (change: SessionChange) => `kronaut:open-change:${change}`;

// The tab's storage holds only what a reload would forget.
function put(change: SessionChange, phase: Phase | undefined): void {
  phases.delete(change);
  if (phase !== undefined) phases.set(change, phase);
  try {
    if (phase === 'open' || phase === 'lost') sessionStorage.setItem(keyOf(change), '1');
    else sessionStorage.removeItem(keyOf(change));
  } catch {}
}

export function recallChanges(): void {
  phases.clear();
  try {
    for (const change of CHANGES) {
      if (sessionStorage.getItem(keyOf(change)) !== null) phases.set(change, 'reloaded');
    }
  } catch {}
}

// The session still works, so no lost answer held a new cookie.
export function sessionWorks(): void {
  for (const [change, phase] of [...phases]) {
    if (phase === 'lost' || phase === 'told') put(change, undefined);
    if (phase === 'reloaded') put(change, 'interrupted');
  }
}

// The change that may be why. The sign-in page tells the person, so nothing else has to.
export function sessionEnded(): SessionChange | null {
  let newest: SessionChange | null = null;
  for (const [change, phase] of [...phases]) {
    put(change, phase === 'interrupted' ? undefined : 'told');
    if (phase !== 'interrupted') newest = change;
  }
  return newest;
}

// The next person at this browser has nothing to do with them.
export function forgetChanges(): void {
  for (const change of CHANGES) put(change, undefined);
}

// Said once: leaving the page that says it settles it.
export function useInterrupted(change: SessionChange): boolean {
  const [was] = useState(() => phases.get(change) === 'interrupted');
  useEffect(
    () => () => {
      if (phases.get(change) === 'interrupted') put(change, undefined);
    },
    [change],
  );
  return was;
}

export function codesAre(where: 'unsaved' | 'saved'): void {
  put('factor', where === 'saved' ? undefined : 'open');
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
  const before = phases.get(change);
  put(change, 'open');
  try {
    const answer = await withinLimit(send());
    put(change, undefined);
    return answer;
  } catch (error) {
    if (isAmbiguous(error)) {
      put(change, 'lost');
      throw new LostAnswer();
    }
    const saysNothing = SAYS_NOTHING.has(errorStatus(error));
    put(change, saysNothing ? before : undefined);
    if (!saysNothing) sessionWorks();
    throw error;
  }
}

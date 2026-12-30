import { useBlocker } from '@tanstack/react-router';
import { useEffect, useRef, useSyncExternalStore } from 'react';

// `codes`: recovery codes on the screen that aren't saved yet. `change`: the answer to a sign-in change is on its way.
// `shown`: saved codes that are still on the screen. `notice`: a text that a page built again would lose.
const STRONGEST_FIRST = ['codes', 'change', 'shown', 'notice'] as const;
export type Hold = (typeof STRONGEST_FIRST)[number];

const holds = new Map<symbol, Hold>();
const listeners = new Set<() => void>();
const waiting = new Set<() => void>();

function strongest(): Hold | null {
  const now = new Set(holds.values());
  return STRONGEST_FIRST.find((hold) => now.has(hold)) ?? null;
}

function isKept(): boolean {
  const hold = strongest();
  return hold !== null && hold !== 'notice';
}

function runDue(): void {
  if (isKept()) return;
  const due = [...waiting];
  waiting.clear();
  for (const run of due) run();
}

function tell(): void {
  for (const listener of listeners) listener();
  // Not at once: one hold can go just before the next one comes.
  queueMicrotask(runDue);
}

function add(hold: Hold): () => void {
  const own = Symbol(hold);
  holds.set(own, hold);
  tell();
  return () => {
    holds.delete(own);
    tell();
  };
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

// For what ends the page without a blocked navigation: signing out, and a new language, which builds every page again.
export function useHeld(): Hold | null {
  return useSyncExternalStore(subscribe, strongest);
}

// Apart from useHeld, because unsaved codes hide a change there.
export function useIsChanging(): boolean {
  return useSyncExternalStore(subscribe, () => [...holds.values()].includes('change'));
}

// False when nothing holds the page. Otherwise it runs once the codes are gone and the answer is there.
export function runOnceFree(run: () => void): boolean {
  if (!isKept()) return false;
  waiting.add(run);
  return true;
}

export function useHold(hold: Hold | null): void {
  useEffect(() => (hold === null ? undefined : add(hold)), [hold]);
}

// Recovery codes are shown only once, so nobody leaves while they are on their way or not saved yet.
export function useStayWhile(hold: 'codes' | 'change' | 'shown' | null, onBlocked: () => void) {
  useHold(hold);
  const blocks = useRef(false);
  blocks.current = hold === 'codes' || hold === 'change';
  useBlocker({
    shouldBlockFn: () => {
      if (blocks.current) onBlocked();
      return blocks.current;
    },
    enableBeforeUnload: () => blocks.current,
  });
}

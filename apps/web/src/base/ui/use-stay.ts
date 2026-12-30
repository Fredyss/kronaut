import { useBlocker } from '@tanstack/react-router';
import { useEffect, useRef, useSyncExternalStore } from 'react';

// `codes`: recovery codes on the screen that aren't saved yet. `change`: the answer to a sign-in change is on its way.
// `shown`: saved codes that are still on the screen.
const STRONGEST_FIRST = ['codes', 'change', 'shown'] as const;
export type Hold = (typeof STRONGEST_FIRST)[number];

const holds = new Map<symbol, Hold>();
const listeners = new Set<() => void>();

function tell(): void {
  for (const listener of listeners) listener();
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

function strongest(): Hold | null {
  const now = new Set(holds.values());
  return STRONGEST_FIRST.find((hold) => now.has(hold)) ?? null;
}

// For what ends the page without a blocked navigation: signing out, and a new language, which builds every page again.
export function useHeld(): Hold | null {
  return useSyncExternalStore(subscribe, strongest);
}

// Recovery codes are shown only once, so nobody leaves while they are on their way or not saved yet. The way to the
// sign-in page stays open for a session that has ended.
export function useStayWhile(hold: Hold | null, onBlocked: () => void): void {
  useEffect(() => (hold === null ? undefined : add(hold)), [hold]);
  const blocks = useRef(false);
  blocks.current = hold === 'codes' || hold === 'change';
  useBlocker({
    shouldBlockFn: ({ next }) => {
      if (!blocks.current || next.pathname === '/login') return false;
      onBlocked();
      return true;
    },
    enableBeforeUnload: () => blocks.current,
  });
}

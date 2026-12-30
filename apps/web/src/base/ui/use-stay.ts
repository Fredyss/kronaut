import { useBlocker } from '@tanstack/react-router';
import { useEffect, useRef, useSyncExternalStore } from 'react';

const holds = new Set<symbol>();
const listeners = new Set<() => void>();

function hold(): () => void {
  const own = Symbol('hold');
  const tell = () => {
    for (const listener of listeners) listener();
  };
  holds.add(own);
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
export function useIsHeld(): boolean {
  return useSyncExternalStore(subscribe, () => holds.size > 0);
}

// Recovery codes are shown only once, so nobody leaves while they are on their way or not saved yet. The way to the
// sign-in page stays open for a session that has ended.
export function useStayWhile(held: boolean, onBlocked: () => void): void {
  useEffect(() => (held ? hold() : undefined), [held]);
  const isHeld = useRef(held);
  isHeld.current = held;
  useBlocker({
    shouldBlockFn: ({ next }) => {
      if (!isHeld.current || next.pathname === '/login') return false;
      onBlocked();
      return true;
    },
    enableBeforeUnload: () => isHeld.current,
  });
}

import { useBlocker } from '@tanstack/react-router';
import { useEffect, useRef, useSyncExternalStore } from 'react';
import { LIMIT_MS } from '../api/lost-answer.ts';

// `codes`: recovery codes on the screen that aren't saved yet. `change`: the answer to a sign-in change is on its way.
// `shown`: saved codes that are still on the screen. `post`: a post is being saved, which takes a few requests: a
// scheduled one is a draft in between. `leaving`: the person is signing out.
const STRONGEST_FIRST = ['codes', 'change', 'shown', 'post', 'leaving'] as const;
export type Hold = (typeof STRONGEST_FIRST)[number];

const KEEPS_PAGE: readonly (Hold | null)[] = ['codes', 'change', 'shown'];
const BLOCKS_LEAVING: readonly (Hold | null)[] = ['codes', 'change'];

interface Held {
  readonly hold: Hold;
  onBlocked(): void;
}

const holds = new Set<Held>();
const listeners = new Set<() => void>();
const waiting = new Set<() => void>();

function strongest(): Hold | null {
  return STRONGEST_FIRST.find((hold) => [...holds].some((held) => held.hold === hold)) ?? null;
}

function runDue(): void {
  if (KEEPS_PAGE.includes(strongest())) return;
  const due = [...waiting];
  waiting.clear();
  for (const run of due) run();
}

function tell(): void {
  for (const listener of listeners) listener();
  // Not at once: one hold can go just before the next one comes.
  queueMicrotask(runDue);
}

// Kept here and not in a component, so that a form that disappears can't let go of its change.
export function startHold(hold: Hold, onBlocked: () => void = () => undefined): () => void {
  const held = { hold, onBlocked };
  holds.add(held);
  tell();
  return () => {
    holds.delete(held);
    tell();
  };
}

// Signing out can fail, and then the person stays.
export async function untilStays(): Promise<void> {
  const isLeaving = () => [...holds].some(({ hold }) => hold === 'leaving');
  if (!isLeaving()) return;
  await new Promise<void>((resolve) => {
    const stop = subscribe(() => {
      if (isLeaving()) return;
      stop();
      resolve();
    });
  });
}

// For work that mustn't be cut off in the middle, but can't hold the page for good either.
export async function holdWhile<T>(hold: Hold, work: () => Promise<T>): Promise<T> {
  const letGo = startHold(hold);
  const timer = setTimeout(letGo, LIMIT_MS);
  try {
    return await work();
  } finally {
    clearTimeout(timer);
    letGo();
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

// For what ends the page without a blocked navigation: signing out, and picking a language, which builds the page again.
export function useHeld(): Hold | null {
  return useSyncExternalStore(subscribe, strongest);
}

// Whether no sign-in change and no save of a post may start now.
export function isBusy(): boolean {
  return [...holds].some(({ hold }) => hold === 'change' || hold === 'leaving');
}

// Apart from useHeld, because unsaved codes hide a change there.
export function useIsChanging(): boolean {
  return useSyncExternalStore(subscribe, () => [...holds].some(({ hold }) => hold === 'change'));
}

export function useIsBusy(): boolean {
  return useSyncExternalStore(subscribe, isBusy);
}

// False when nothing keeps the page. Otherwise it runs once the codes are gone and the answer is there.
export function runOnceFree(run: () => void): boolean {
  if (!KEEPS_PAGE.includes(strongest())) return false;
  waiting.add(run);
  return true;
}

export function useHold(hold: Hold | null, onBlocked?: () => void): void {
  const blocked = useRef(onBlocked);
  blocked.current = onBlocked;
  useEffect(() => (hold === null ? undefined : startHold(hold, () => blocked.current?.())), [hold]);
}

// Once for all pages. Recovery codes are shown only once, so nobody leaves while they are on their way or not saved.
export function useKeepPage(): void {
  const blocks = () => BLOCKS_LEAVING.includes(strongest());
  useBlocker({
    shouldBlockFn: () => {
      if (!blocks()) return false;
      const hold = strongest();
      for (const held of holds) if (held.hold === hold) held.onBlocked();
      return true;
    },
    enableBeforeUnload: blocks,
  });
}

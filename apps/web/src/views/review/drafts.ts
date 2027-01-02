import { useSyncExternalStore } from 'react';

// The locale gate remounts the page on every switch; only memory survives that, and nothing here is stored or put in the URL.
const drafts = new Map<string, string>();
const listeners = new Set<() => void>();

export const CODE_DRAFT = 'code';
export const CODE_SENT = 'code-sent';

export interface HeldLink {
  readonly token: string;
  readonly arrival: number;
}

let held: HeldLink | null = null;
let arrivals = 0;
let latest: string | null = null;
let links = 0;

// Comments and decisions stay for the same link, but another one can belong to somebody else.
export function keptKey(kind: 'comment' | 'decision' | 'outcome', id: string): string {
  return `${kind}:${links}:${id}`;
}

// A code belongs to the session that asked for it, and every opening starts a new one.
export function heldLink(fromHash: string | null): HeldLink | null {
  if (fromHash === null) return held;
  arrivals += 1;
  held = { token: fromHash, arrival: arrivals };
  if (fromHash !== latest) links += 1;
  latest = fromHash;
  drafts.delete(CODE_DRAFT);
  drafts.delete(CODE_SENT);
  return held;
}

// For an answer about a code that comes late: whether the page is still in the opening it was asked for in.
export function sameLink(): () => boolean {
  const then = arrivals;
  return () => then === arrivals;
}

export function dropLink(): void {
  held = null;
}

export function clearDrafts(): void {
  drafts.clear();
  latest = null;
  dropLink();
}

function write(key: string, next: string): void {
  if (next === '') drafts.delete(key);
  else drafts.set(key, next);
  for (const listener of listeners) listener();
}

// The form can be gone by the time its comment is sent, and the text in the next one can be another.
export function clearSent(key: string, sent: string): void {
  if (drafts.get(key)?.trim() === sent) write(key, '');
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useDraft(key: string) {
  const value = useSyncExternalStore(subscribe, () => drafts.get(key) ?? '');
  return [value, (next: string) => write(key, next)] as const;
}

import { useState } from 'react';

// The locale gate remounts the page on every switch; only memory survives that, and nothing here is stored or put in the URL.
const drafts = new Map<string, string>();

export const CODE_DRAFT = 'code';
export const CODE_SENT = 'code-sent';

export function commentKey(postId: string): string {
  return `comment:${postId}`;
}

export interface HeldLink {
  readonly token: string;
  readonly arrival: number;
}

let held: HeldLink | null = null;
let arrivals = 0;

// A code belongs to the session that asked for it, and every opening starts a new one.
export function heldLink(fromHash: string | null): HeldLink | null {
  if (fromHash === null) return held;
  arrivals += 1;
  held = { token: fromHash, arrival: arrivals };
  drafts.delete(CODE_DRAFT);
  drafts.delete(CODE_SENT);
  return held;
}

// For an answer that comes late: whether the page still shows the link that was there when it was asked for.
export function sameLink(): () => boolean {
  const then = arrivals;
  return () => then === arrivals;
}

export function dropLink(): void {
  held = null;
}

export function clearDrafts(): void {
  drafts.clear();
  dropLink();
}

export function useDraft(key: string) {
  const [value, setValue] = useState(() => drafts.get(key) ?? '');
  const set = (next: string) => {
    if (next === '') drafts.delete(key);
    else drafts.set(key, next);
    setValue(next);
  };
  return [value, set] as const;
}

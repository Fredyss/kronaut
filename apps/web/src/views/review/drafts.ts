import { useState } from 'react';

// The locale gate remounts the page on every switch; only memory survives that, and nothing here is stored or put in the URL.
const drafts = new Map<string, string>();

export const CODE_DRAFT = 'code';
export const CODE_SENT = 'code-sent';

export function commentKey(postId: string): string {
  return `comment:${postId}`;
}

export function clearDrafts(): void {
  drafts.clear();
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

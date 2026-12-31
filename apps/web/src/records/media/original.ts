import type { MediaGetResponse } from '@kronaut/sdk';
import { m } from '../../base/locale/i18n.ts';

type Original = MediaGetResponse['original'];

const GONE = {
  cleared: () => m.video_cleared(),
  damaged: () => m.file_damaged(),
} as const;

type Gone = keyof typeof GONE;

export function gone(original: Original | undefined): Gone | null {
  return original === 'cleared' || original === 'damaged' ? original : null;
}

// A damaged file counts too: the server reads it again before it is used, and refuses when it is still damaged.
export function usable(original: Original | undefined): boolean {
  return original === 'stored' || original === 'damaged';
}

export function goneNote(original: Original | undefined): string | null {
  const why = gone(original);
  return why === null ? null : GONE[why]();
}

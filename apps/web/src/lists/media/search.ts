import { isMediaId } from '../../composer/compose/search.ts';

export interface MediaSearch {
  // The video to open, from a page that links to it.
  readonly video?: string;
}

export function mediaSearch({ video }: Record<string, unknown>): MediaSearch {
  return isMediaId(video) ? { video } : {};
}

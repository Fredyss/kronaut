import { isMediaId } from '../../composer/compose/search.ts';

export interface MediaSearch {
  // The video to open, from a page that links to it.
  readonly video?: string | undefined;
}

// Named also when it is none: the router keeps what the address says for a name that is left out.
export function mediaSearch({ video }: Record<string, unknown>): MediaSearch {
  return { video: isMediaId(video) ? video : undefined };
}

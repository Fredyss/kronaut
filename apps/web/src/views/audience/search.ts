import { brandParam } from '../../records/brands/search.ts';

export const STATES = ['new', 'answered', 'done'] as const;
export type CommentState = (typeof STATES)[number];

export interface AudienceSearch {
  readonly brand?: string;
  readonly channel?: string;
  readonly state?: CommentState;
}

const CHANNEL_ID = /^acct_[0-9a-hjkmnp-tv-z]{26}$/;

function isState(value: unknown): value is CommentState {
  return STATES.some((state) => state === value);
}

export function audienceSearch(search: Record<string, unknown>): AudienceSearch {
  const brand = brandParam(search.brand);
  const { channel, state } = search;
  return {
    ...(brand === undefined ? {} : { brand }),
    ...(typeof channel === 'string' && CHANNEL_ID.test(channel) ? { channel } : {}),
    ...(isState(state) ? { state } : {}),
  };
}

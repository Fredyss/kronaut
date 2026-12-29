export const AI_COMPANY = 'anthropic';

// A change to what any kind sends, not only to this list, raises the version: every workspace then opts in again.
export const DATA_VERSION = 1;

export const DATA_KINDS = [
  'brief',
  'rewrite_text',
  'brand',
  'channels',
  'free_times',
  'recent_posts',
  'images',
] as const;

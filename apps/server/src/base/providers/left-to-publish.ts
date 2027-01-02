import type { IssueCode } from '@kronaut/compose';

// The check before scheduling finds these. The publish code refuses them as well, before it sends the part that breaks
// them, so the claim leaves them to it: a blank reply then doesn't keep back a whole post that is scheduled already.
export const LEFT_TO_PUBLISH: ReadonlySet<IssueCode> = new Set<IssueCode>([
  'item_empty',
  'too_many_hashtags',
  'too_many_mentions',
  'too_many_videos',
  'media_repeated',
  'media_total_too_large',
  'image_sides_too_long',
  'resolution_too_low',
]);

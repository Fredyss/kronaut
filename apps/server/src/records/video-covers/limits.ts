import type { CoverRef, PostTypeSpec, PublishItem } from '@kronaut/core';
import { setsCoverLater } from './covers.ts';

// The rules of today: a post may have been approved under others.
export function takesCover(
  postType: PostTypeSpec,
  { mime, bytes }: Pick<CoverRef, 'mime' | 'bytes'>,
): boolean {
  const limits = postType.media.video?.cover;
  return limits === undefined || (limits.mimes.includes(mime) && bytes <= limits.maxBytes);
}

// A cover of its own result that the network wouldn't take is left out: it is never sent, so neither its file nor its AI
// label counts.
export function withoutRefusedCover(postType: PostTypeSpec, item: PublishItem): PublishItem {
  if (!setsCoverLater(postType)) return item;
  const media = item.media.map((ref) => {
    if (ref.cover === undefined || takesCover(postType, ref.cover)) return ref;
    const { cover: _refused, ...video } = ref;
    return video;
  });
  return { ...item, media };
}

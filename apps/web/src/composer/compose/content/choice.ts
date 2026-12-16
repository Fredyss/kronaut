import type { Channel } from '../../../records/channels/queries.ts';

export type PublishChoice =
  | { readonly kind: 'ok'; readonly publishType: string }
  | { readonly kind: 'needs_image' }
  | { readonly kind: 'needs_video' }
  | { readonly kind: 'image_too_large'; readonly maxBytes: number }
  | { readonly kind: 'images_too_large'; readonly maxBytes: number }
  | { readonly kind: 'image_type_unsupported' }
  | { readonly kind: 'too_many_images'; readonly max: number }
  | { readonly kind: 'video_unsupported' }
  | { readonly kind: 'unsupported' };

export type ImageFacts = Pick<File, 'size' | 'type'>;

export interface MediaFacts {
  readonly images: readonly ImageFacts[];
  readonly video: boolean;
}

export const NO_MEDIA: MediaFacts = { images: [], video: false };

type PostType = Channel['postTypes'][number];

interface Counted {
  readonly images: number;
  readonly video: boolean;
}

function takes(type: PostType, { images, video }: Counted): boolean {
  const { media } = type;
  const count = images + (video ? 1 : 0);
  if (count < media.minCount || count > media.maxCount) return false;
  if (images > 0 && media.image === null) return false;
  if (video && type.video === null) return false;
  return images === 0 || !video || media.mixed;
}

function refusal(types: readonly PostType[], { images, video }: Counted): PublishChoice {
  const imageTypes = types.filter((type) => type.media.image !== null);
  if (images === 0 && !video) {
    return imageTypes.length > 0 ? { kind: 'needs_image' } : { kind: 'needs_video' };
  }
  if (video && types.every((type) => type.video === null)) return { kind: 'video_unsupported' };
  if (images > 0 && imageTypes.length === 0) return { kind: 'unsupported' };
  const max = Math.max(0, ...imageTypes.map((type) => type.media.maxCount));
  if (!video && images > max) return { kind: 'too_many_images', max };
  return { kind: 'unsupported' };
}

function fileProblem({ image, maxTotalBytes }: PostType['media'], images: readonly ImageFacts[]) {
  if (image === null) return null;
  if (images.some((file) => !image.mimes.includes(file.type))) {
    return { kind: 'image_type_unsupported' } as const;
  }
  if (images.some((file) => file.size > image.maxBytes)) {
    return { kind: 'image_too_large', maxBytes: image.maxBytes } as const;
  }
  const total = images.reduce((sum, file) => sum + file.size, 0);
  return maxTotalBytes !== null && total > maxTotalBytes
    ? ({ kind: 'images_too_large', maxBytes: maxTotalBytes } as const)
    : null;
}

// The first post type in the manifest's order whose rules take this media, files included, as the server's RSS picker does.
export function choiceFor(channel: Channel, { images, video }: MediaFacts): PublishChoice {
  if (channel.status !== 'active' || channel.postTypes.length === 0) return { kind: 'unsupported' };
  const counted = { images: images.length, video };
  const fitting = channel.postTypes.filter((candidate) => takes(candidate, counted));
  const [first] = fitting;
  if (first === undefined) return refusal(channel.postTypes, counted);
  const type = fitting.find((candidate) => fileProblem(candidate.media, images) === null);
  if (type === undefined) return fileProblem(first.media, images) ?? { kind: 'unsupported' };
  return { kind: 'ok', publishType: type.id };
}

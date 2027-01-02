import type {
  ImageLimits,
  MediaLimits,
  MediaRef,
  PostTypeSpec,
  PublishInput,
  VideoLimits,
} from '@kronaut/core';
import { countHashtags, countMentions } from '@kronaut/core/text-marks';
import { permanent } from '../_kit/failure.ts';
import type { Plan } from '../_kit/meta-container-state.ts';
import { checkAspect, checkImageFile, checkVideoFile, planOf } from '../_kit/meta-input.ts';
import { type InstagramSettings, instagramManifest } from './manifest.ts';
import type { InstagramCredentials } from './runtime.ts';

export type Input = PublishInput<InstagramCredentials, InstagramSettings>;

function checkImage(limits: MediaLimits, image: ImageLimits, ref: MediaRef): void {
  checkImageFile(image, ref);
  checkAspect(image, ref);
  if (ref.altText !== undefined && ref.altText.length > limits.altText.maxLength)
    throw permanent('alt_text_too_long');
}

function checkCover(video: VideoLimits, { cover }: MediaRef): void {
  if (cover === undefined || video.cover === undefined) return;
  if (!video.cover.mimes.includes(cover.mime)) throw permanent('cover_type_unsupported');
  if (cover.bytes > video.cover.maxBytes) throw permanent('cover_too_large');
}

function checkMedia(spec: PostTypeSpec, media: readonly MediaRef[]): void {
  const limits = spec.media;
  const { image, video } = limits;
  if (image === undefined && video === undefined)
    throw new Error(`instagram ${spec.id} lacks media limits`);
  if (media.length < limits.minCount) throw permanent('too_few_images');
  if (media.length > limits.maxCount) throw permanent('too_many_images');
  if (new Set(media.map((ref) => ref.id)).size !== media.length) throw permanent('media_duplicate');
  for (const ref of media) {
    if (image !== undefined) checkImage(limits, image, ref);
    else if (video !== undefined) {
      checkVideoFile(video, ref);
      checkCover(video, ref);
    }
  }
}

function checkCaption(spec: PostTypeSpec, text: string): void {
  for (const limit of spec.text) {
    if (limit.counting !== 'utf16') throw new Error(`instagram counts ${limit.counting}`);
    if (text.length > limit.max) throw permanent('caption_too_long');
  }
  const { maxHashtags, maxMentions } = spec;
  if (maxHashtags !== undefined && countHashtags(text) > maxHashtags)
    throw permanent('too_many_hashtags');
  if (maxMentions !== undefined && countMentions(text) > maxMentions)
    throw permanent('too_many_mentions');
}

export function checkInput(input: Input): Plan {
  const plan = planOf(instagramManifest, input);
  checkMedia(plan.spec, plan.item.media);
  checkCaption(plan.spec, plan.item.text);
  return plan;
}

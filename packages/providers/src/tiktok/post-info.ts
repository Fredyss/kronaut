import type { MediaRef } from '@kronaut/core';
import { permanent } from '../_kit/meta-graph.ts';
import { type Interaction, type TiktokConsent, tiktokConsent } from './consent.ts';
import { type CreatorInfo, disabledInteractions } from './creator.ts';
import type { TiktokSettings } from './manifest.ts';

export interface PostParts {
  readonly consent: TiktokConsent;
  readonly creator: CreatorInfo;
  readonly settings: TiktokSettings;
  readonly caption: string;
  readonly video: MediaRef;
}

export function consentOf(value: unknown): TiktokConsent {
  const parsed = tiktokConsent.safeParse(value);
  if (!parsed.success) throw permanent('consent_missing');
  return parsed.data;
}

function checkCreator({ consent, creator, video }: PostParts): void {
  if (!creator.privacy_level_options.includes(consent.privacyLevel))
    throw permanent('privacy_level_option_mismatch');
  const maxSec = creator.max_video_post_duration_sec;
  if (maxSec !== undefined && (video.durationMs ?? 0) > maxSec * 1000)
    throw permanent('duration_too_long');
}

export function postInfo(parts: PostParts): Readonly<Record<string, unknown>> {
  checkCreator(parts);
  const { consent, creator, settings, caption, video } = parts;
  const off = new Set(disabledInteractions(creator));
  const allowed = (field: Interaction) => consent[field] && !off.has(field);
  const cover = settings.coverTimestampMs;
  return {
    privacy_level: consent.privacyLevel,
    ...(caption === '' ? {} : { title: caption }),
    disable_comment: !allowed('allowComment'),
    disable_duet: !allowed('allowDuet'),
    disable_stitch: !allowed('allowStitch'),
    ...(cover === undefined ? {} : { video_cover_timestamp_ms: cover }),
    brand_organic_toggle: consent.disclosure.yourBrand,
    brand_content_toggle: consent.disclosure.brandedContent,
    is_aigc: video.aiGenerated,
  };
}

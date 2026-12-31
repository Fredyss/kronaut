import { accountPostType } from '@kronaut/compose';
import type {
  CoverLimits,
  ImageLimits,
  MediaLimits,
  TextCounting,
  VideoLimits,
} from '@kronaut/core';
import * as z from 'zod';
import type { ProviderEntry } from './providers.ts';

const TEXT_COUNTINGS = [
  'x-weighted',
  'mastodon',
  'threads',
  'graphemes',
  'utf16',
  'utf8-bytes',
] as const satisfies readonly TextCounting[];

const RatioSchema = z.object({ width: z.number().int(), height: z.number().int() });

export const CoverUseSchema = z.object({
  setBy: z
    .enum(['kronaut', 'person', 'nobody'])
    .describe(
      'Who sets the cover on this channel: Kronaut, the person who publishes the post by hand, or nobody, because the network gets the video without it.',
    ),
  shows: z
    .array(RatioSchema)
    .describe(
      'The middle parts of the picture that the network shows, the main one first; empty when it shows all of it.',
    ),
});

export type CoverUse = z.input<typeof CoverUseSchema>;

const TextLimitSchema = z.object({
  counting: z.enum(TEXT_COUNTINGS),
  max: z.number().int(),
  urlWeight: z.number().int().optional(),
});

export const PostTypeRulesSchema = z.object({
  id: z.string(),
  text: z.array(TextLimitSchema),
  maxLinks: z.number().int().nullable(),
  forbiddenChars: z.string().optional(),
  media: z.object({
    minCount: z.number().int(),
    maxCount: z.number().int(),
    mixed: z.boolean(),
    maxTotalBytes: z.number().int().nullable(),
    image: z.object({ mimes: z.array(z.string()), maxBytes: z.number().int() }).nullable(),
  }),
  imageAspect: z.object({ min: RatioSchema, max: RatioSchema }).nullable(),
  video: z
    .object({
      mimes: z.array(z.string()),
      maxBytes: z.number().int(),
      minDurationMs: z.number().int(),
      maxDurationMs: z.number().int(),
      aspect: z.object({ min: RatioSchema, max: RatioSchema }).nullable(),
      maxFrameRate: z.number().nullable(),
      maxPixels: z.number().int().nullable(),
      cover: z
        .object({
          mimes: z.array(z.string()),
          maxBytes: z.number().int(),
          shows: z
            .array(RatioSchema)
            .describe(
              'The middle parts of the picture that the network shows, the main one first; empty when it shows all of it.',
            ),
          tall: z
            .object({ maxDurationMs: z.number().int(), shows: z.array(RatioSchema) })
            .nullable()
            .describe(
              "The same for a video that isn't wider than high and no longer than maxDurationMs; null when the network makes no difference.",
            ),
        })
        .nullable()
        .describe(
          "The rules for a video's cover; null when the channel gets the video without it.",
        ),
    })
    .nullable(),
  thread: z.object({ maxItems: z.number().int() }).nullable(),
  comment: z.object({ text: z.array(TextLimitSchema) }).nullable(),
});

export const CostSchema = z.object({
  usdMicros: z.number().int(),
  linkUsdMicros: z.number().int().nullable(),
  asOf: z.string(),
  sourceUrl: z.string(),
});

function imageAspect(image: ImageLimits | undefined) {
  if (image?.minAspect === undefined || image.maxAspect === undefined) return null;
  return { min: { ...image.minAspect }, max: { ...image.maxAspect } };
}

function mediaRules(media: MediaLimits) {
  const { minCount, maxCount, mixed, image } = media;
  return {
    minCount,
    maxCount,
    mixed,
    maxTotalBytes: media.maxTotalBytes ?? null,
    image: image === undefined ? null : { mimes: [...image.mimes], maxBytes: image.maxBytes },
  };
}

function coverRules(cover: CoverLimits | undefined) {
  if (cover === undefined) return null;
  const { mimes, maxBytes, shows, tall } = cover;
  return {
    mimes: [...mimes],
    maxBytes,
    shows: shows.map((part) => ({ ...part })),
    tall:
      tall === undefined
        ? null
        : { maxDurationMs: tall.maxDurationMs, shows: tall.shows.map((part) => ({ ...part })) },
  };
}

interface CoverTarget {
  readonly publishType: string;
  readonly deliveryMode: string;
  readonly capabilities: unknown;
}

interface VideoShape {
  readonly width: number | null;
  readonly height: number | null;
  readonly durationMs: number | null;
}

const isTall = ({ width, height, durationMs }: VideoShape, longest: number): boolean =>
  width !== null &&
  height !== null &&
  durationMs !== null &&
  width <= height &&
  durationMs <= longest;

export function coverUse(
  entry: ProviderEntry | undefined,
  target: CoverTarget,
): (video: VideoShape) => CoverUse {
  const postType =
    entry && accountPostType(entry.manifest, target.publishType, target.capabilities);
  const rules = coverRules(postType?.media.video?.cover);
  const setBy = rules === null ? 'nobody' : 'kronaut';
  const tall = rules?.tall ?? null;
  return (video) => ({
    setBy: target.deliveryMode === 'reminder' ? 'person' : setBy,
    shows: tall !== null && isTall(video, tall.maxDurationMs) ? tall.shows : (rules?.shows ?? []),
  });
}

function videoRules(video: VideoLimits | undefined) {
  if (video === undefined) return null;
  const aspect =
    video.minAspect === undefined || video.maxAspect === undefined
      ? null
      : { min: { ...video.minAspect }, max: { ...video.maxAspect } };
  const { mimes, maxBytes, minDurationMs, maxDurationMs } = video;
  return {
    mimes: [...mimes],
    maxBytes,
    minDurationMs,
    maxDurationMs,
    aspect,
    maxFrameRate: video.maxFrameRate ?? null,
    maxPixels: video.maxPixels ?? null,
    cover: coverRules(video.cover),
  };
}

function postTypes(
  entry: ProviderEntry | undefined,
  capabilities: unknown,
): z.input<typeof PostTypeRulesSchema>[] {
  if (entry === undefined) return [];
  const { manifest } = entry;
  return manifest.postTypes.flatMap(({ id }) => {
    const postType = accountPostType(manifest, id, capabilities);
    if (postType === undefined || postType.delivery === 'unsupported') return [];
    return [
      {
        id,
        text: [...postType.text],
        maxLinks: postType.maxLinks ?? null,
        ...(postType.forbiddenChars === undefined
          ? {}
          : { forbiddenChars: postType.forbiddenChars }),
        media: mediaRules(postType.media),
        imageAspect: imageAspect(postType.media.image),
        video: videoRules(postType.media.video),
        thread: postType.thread === undefined ? null : { maxItems: postType.thread.maxItems },
        comment: postType.comment === undefined ? null : { text: [...postType.comment.text] },
      },
    ];
  });
}

function costPerPost(entry: ProviderEntry | undefined): z.input<typeof CostSchema> | null {
  const cost = entry?.manifest.cost;
  if (cost?.model !== 'per_post' || cost.perPost === undefined) return null;
  const { usdMicros, linkUsdMicros, asOf, sourceUrl } = cost.perPost;
  return { usdMicros, linkUsdMicros: linkUsdMicros ?? null, asOf, sourceUrl };
}

export function providerRules(entry: ProviderEntry | undefined, capabilities: unknown) {
  return {
    postTypes: postTypes(entry, capabilities),
    requiredSettings: [...(entry?.manifest.requiredSettings ?? [])],
    settingOptions: entry?.manifest.accountSettingOptions?.(capabilities) ?? {},
    preview: entry?.manifest.preview ?? 'short-feed',
    manualOnly: entry?.manifest.manualOnly === true,
    noRepeats: entry?.manifest.noRepeats === true,
    warnDuplicateText: entry?.manifest.warnDuplicateText === true,
    cost: costPerPost(entry),
    needsConsent: entry?.manifest.consentSettings !== undefined,
    insightsAvailable: entry?.manifest.auth.insightsScope !== undefined,
  };
}

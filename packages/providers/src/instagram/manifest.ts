import type { MediaLimits, ProviderManifest, TextLimit } from '@kronaut/core';
import * as z from 'zod';
import { commentPostType, firstComment } from '../_kit/meta-comment.ts';

const instagramSettings = z.object({});
export type InstagramSettings = z.infer<typeof instagramSettings>;

export const INSTAGRAM_INSIGHTS_SCOPE = 'instagram_business_manage_insights';

export const INSTAGRAM_SCOPES = [
  'instagram_business_basic',
  'instagram_business_content_publish',
  'instagram_business_manage_comments',
  INSTAGRAM_INSIGHTS_SCOPE,
] as const;

const DAY_MS = 24 * 60 * 60 * 1000;

const caption: readonly TextLimit[] = [{ counting: 'utf16', max: 2_200 }];
const comment = firstComment(caption);
const CAPTION = { text: caption, maxHashtags: 30, maxMentions: 20 } as const;

function jpegs(minCount: number, maxCount: number): MediaLimits {
  return {
    minCount,
    maxCount,
    image: {
      mimes: ['image/jpeg'],
      maxBytes: 8_000_000,
      minAspect: { width: 4, height: 5 },
      maxAspect: { width: 191, height: 100 },
    },
    mixed: false,
    distinctFiles: true,
    altText: { supported: true, required: false, maxLength: 1_000, counting: 'utf16' },
    aiLabel: true,
  };
}

const reel: MediaLimits = {
  minCount: 1,
  maxCount: 1,
  video: {
    mimes: ['video/mp4'],
    maxBytes: 300_000_000,
    minDurationMs: 3_000,
    maxDurationMs: 900_000,
    minAspect: { width: 1, height: 100 },
    maxAspect: { width: 10, height: 1 },
    cover: {
      mimes: ['image/jpeg'],
      maxBytes: 8_000_000,
      shows: [
        { width: 9, height: 16 },
        { width: 1, height: 1 },
      ],
    },
  },
  mixed: false,
  altText: { supported: false, required: false, maxLength: 0 },
  aiLabel: true,
};

const containerPolling = { pollIntervalMs: 60_000, giveUpAfterMs: 5 * 60_000 };
// Instagram processes a Reel container far longer than an image one, so the default five minutes would give up too early.
const reelPolling = { pollIntervalMs: 60_000, giveUpAfterMs: 20 * 60_000 };

export const instagramManifest: ProviderManifest<InstagramSettings> = {
  id: 'instagram',
  apiVersion: { version: 'v26.0' },
  availability: { state: 'experimental' },
  auth: {
    connect: 'redirect',
    kind: 'oauth',
    refresh: 'self_refresh',
    accessTtlMs: 60 * DAY_MS,
    warnLeadMs: 7 * DAY_MS,
    scopes: INSTAGRAM_SCOPES,
    insightsScope: INSTAGRAM_INSIGHTS_SCOPE,
  },
  registration: {
    kind: 'client_secret',
    clientIdLabel: 'instagram app id',
    clientIdPattern: /^\d{1,32}$/,
    stdin: [{ secret: 'app_secret', env: 'INSTAGRAM_APP_SECRET' }],
    lifecycleCallbacks: 'meta',
  },
  postTypes: [
    {
      id: 'image',
      delivery: 'api',
      steps: [
        { id: 'create_container', effect: 'private' },
        { id: 'publish_container', effect: 'public' },
      ],
      ...CAPTION,
      media: jpegs(1, 1),
      async: containerPolling,
      comment,
    },
    {
      id: 'carousel',
      delivery: 'api',
      steps: [
        { id: 'create_children', effect: 'private' },
        { id: 'create_container', effect: 'private' },
        { id: 'publish_container', effect: 'public' },
      ],
      ...CAPTION,
      media: jpegs(2, 20),
      async: containerPolling,
      comment,
    },
    {
      id: 'reel',
      delivery: 'api',
      steps: [
        { id: 'create_container', effect: 'private' },
        { id: 'publish_container', effect: 'public' },
      ],
      ...CAPTION,
      media: reel,
      async: reelPolling,
      comment,
    },
  ],
  settings: instagramSettings,
  cost: { model: 'free' },
  verify: { mode: 'status_by_ref', windowMs: 10 * 60 * 1000 },
  rateLimits: [
    {
      scope: 'account',
      bucket: 'publishes_day',
      capacity: 50,
      refillPerHour: 50 / 24,
      costPerPost: 1,
    },
    {
      scope: 'account',
      bucket: 'containers_day',
      capacity: 400,
      refillPerHour: 400 / 24,
      costPerPost: 1,
    },
  ],
  concurrency: 1,
  preview: 'media-grid',
  capabilities: { analytics: true, delete: false },
  egressHosts: ['api.instagram.com', 'graph.instagram.com'],
  setupCaveats: [
    { kind: 'login_availability', checked: '2026-12-29' },
    { kind: 'app_review', checked: '2026-10-23' },
    { kind: 'business_verification', checked: '2026-10-23' },
  ],
  accountPostType: commentPostType,
};

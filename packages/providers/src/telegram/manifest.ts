import type { PostTypeSpec, ProviderManifest } from '@kronaut/core';
import * as z from 'zod';

const telegramSettings = z.object({});
export type TelegramSettings = z.infer<typeof telegramSettings>;

export const SEND_MESSAGE_STEP = 'send_message';
export const SEND_MEDIA_STEP = 'send_media';

export const PHOTO_MAX_BYTES = 10_000_000;
export const VIDEO_MAX_BYTES = 50_000_000;
// Every file of a send travels in one request under the 30 s provider egress deadline.
export const REQUEST_MAX_BYTES = 50_000_000;
export const PHOTO_SHAPE = { maxSides: 10_000, maxRatio: 20 } as const;
export const ALBUM_MAX_ITEMS = 10;
export const PHOTO_MIMES = ['image/jpeg', 'image/png'] as const;
export const VIDEO_MIME = 'video/mp4';

const NO_ALT_TEXT = { supported: false, required: false, maxLength: 0 } as const;

const TELEGRAM_MESSAGE: PostTypeSpec = {
  id: 'message',
  delivery: 'api',
  steps: [{ id: SEND_MESSAGE_STEP, effect: 'public' }],
  text: [{ counting: 'utf16', max: 4_096 }],
  media: { minCount: 0, maxCount: 0, mixed: false, altText: NO_ALT_TEXT, aiLabel: false },
};

const TELEGRAM_MEDIA: PostTypeSpec = {
  id: 'media',
  delivery: 'api',
  steps: [{ id: SEND_MEDIA_STEP, effect: 'public' }],
  text: [{ counting: 'utf16', max: 1_024 }],
  media: {
    minCount: 1,
    maxCount: ALBUM_MAX_ITEMS,
    image: {
      mimes: PHOTO_MIMES,
      maxBytes: PHOTO_MAX_BYTES,
      maxWidthPlusHeight: PHOTO_SHAPE.maxSides,
      minAspect: { width: 1, height: PHOTO_SHAPE.maxRatio },
      maxAspect: { width: PHOTO_SHAPE.maxRatio, height: 1 },
    },
    video: {
      mimes: [VIDEO_MIME],
      maxBytes: VIDEO_MAX_BYTES,
      minDurationMs: 0,
      maxDurationMs: Number.MAX_SAFE_INTEGER,
    },
    mixed: true,
    altText: NO_ALT_TEXT,
    aiLabel: false,
    maxTotalBytes: REQUEST_MAX_BYTES,
  },
};

export const telegramManifest: ProviderManifest<TelegramSettings> = {
  id: 'telegram',
  apiVersion: { version: '10.5' },
  availability: { state: 'experimental' },
  auth: { connect: 'chat', kind: 'bot_token', refresh: 'none', warnLeadMs: 0 },
  registration: { kind: 'bot_token' },
  postTypes: [TELEGRAM_MESSAGE, TELEGRAM_MEDIA],
  settings: telegramSettings,
  cost: { model: 'free' },
  verify: { mode: 'none', windowMs: 0 },
  rateLimits: [],
  concurrency: 1,
  preview: 'chat',
  capabilities: { analytics: false, delete: false },
  egressHosts: ['api.telegram.org'],
  workspaceApps: true,
};

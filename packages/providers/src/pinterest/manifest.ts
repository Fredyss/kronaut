import type { MediaLimits, ProviderManifest, TextLimit } from '@kronaut/core';
import * as z from 'zod';
import { boardOptions } from './boards.ts';

const TITLE_MAX = 100;
const LINK_MAX = 2048;
const BOARD_ID = /^\d{1,32}$/;

function isHttps(value: string): boolean {
  return URL.canParse(value) && new URL(value).protocol === 'https:';
}

const pinterestSettings = z.object({
  boardId: z.string().regex(BOARD_ID).optional(),
  title: z
    .string()
    .transform((title) => title.normalize('NFC'))
    .pipe(z.string().max(TITLE_MAX))
    .optional(),
  link: z.string().max(LINK_MAX).refine(isHttps).optional(),
});
export type PinterestSettings = z.infer<typeof pinterestSettings>;

const DAY_MS = 24 * 60 * 60 * 1000;
const WRITES_PER_MINUTE = 100;

export const DESCRIPTION_MAX = 800;
const description: readonly TextLimit[] = [{ counting: 'utf16', max: DESCRIPTION_MAX }];
const altText = { supported: true, required: false, maxLength: 500, counting: 'utf16' } as const;

// Pinterest refuses a Pin whose images together pass this size.
export const PIN_MAX_TOTAL_BYTES = 8_000_000;

function images(minCount: number, maxCount: number): MediaLimits {
  return {
    minCount,
    maxCount,
    image: { mimes: ['image/jpeg', 'image/png'], maxBytes: 8_000_000 },
    maxTotalBytes: PIN_MAX_TOTAL_BYTES,
    mixed: false,
    altText,
    aiLabel: false,
  };
}

export const videoPolling = { pollIntervalMs: 30_000, giveUpAfterMs: 30 * 60_000 };

export const PINTEREST_SCOPES = [
  'boards:read',
  'boards:write',
  'pins:read',
  'pins:write',
  'user_accounts:read',
] as const;

export const pinterestManifest: ProviderManifest<PinterestSettings> = {
  id: 'pinterest',
  apiVersion: { version: 'v5' },
  availability: { state: 'experimental', caveatKey: 'pinterest_business_accounts' },
  auth: {
    connect: 'redirect',
    kind: 'oauth',
    refresh: 'rotating',
    accessTtlMs: 30 * DAY_MS,
    refreshTtlMs: 60 * DAY_MS,
    warnLeadMs: DAY_MS,
    scopes: PINTEREST_SCOPES,
  },
  registration: {
    kind: 'client_secret',
    clientIdLabel: 'pinterest app id',
    clientIdPattern: /^\d{1,32}$/,
    stdin: [{ secret: 'client_secret', env: 'PINTEREST_APP_SECRET' }],
  },
  postTypes: [
    {
      id: 'pin',
      delivery: 'api',
      steps: [{ id: 'create', effect: 'public' }],
      text: description,
      media: images(1, 1),
    },
    {
      id: 'video',
      delivery: 'api',
      steps: [
        { id: 'register', effect: 'private' },
        { id: 'upload', effect: 'private' },
        { id: 'create', effect: 'public' },
      ],
      text: description,
      media: {
        minCount: 1,
        maxCount: 1,
        video: {
          mimes: ['video/mp4'],
          // The whole file goes in one S3 POST under the 30 s provider egress deadline (~13 Mbit/s).
          maxBytes: 50_000_000,
          minDurationMs: 4_000,
          maxDurationMs: 900_000,
        },
        mixed: false,
        altText,
        aiLabel: false,
      },
      async: videoPolling,
    },
    {
      id: 'carousel',
      delivery: 'api',
      steps: [{ id: 'create', effect: 'public' }],
      text: description,
      media: images(2, 5),
    },
  ],
  settings: pinterestSettings,
  requiredSettings: ['boardId'],
  presetSettings: ['boardId'],
  cost: { model: 'free' },
  verify: { mode: 'list_recent_match', windowMs: 60 * 60 * 1000 },
  rateLimits: [
    {
      scope: 'account',
      bucket: 'org_write_minute',
      capacity: WRITES_PER_MINUTE,
      refillPerHour: WRITES_PER_MINUTE * 60,
      costPerPost: 1,
    },
  ],
  concurrency: 1,
  preview: 'media-grid',
  capabilities: { analytics: true, delete: false },
  dataRetention: { disconnectedDays: 7, lapsedDays: 30 },
  egressHosts: ['api.pinterest.com', 'pinterest-media-upload.s3-accelerate.amazonaws.com'],
  manualOnly: true,
  accountSettingOptions: boardOptions,
  setupCaveats: [{ kind: 'trial_access', checked: '2026-11-30' }],
};

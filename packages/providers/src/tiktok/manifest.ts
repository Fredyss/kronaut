import type { ProviderManifest, RateLimitSpec } from '@kronaut/core';
import * as z from 'zod';
import { tiktokConsent } from './consent.ts';

const tiktokSettings = z.object({
  coverTimestampMs: z.number().int().min(0).max(600_000).optional(),
});
export type TiktokSettings = z.infer<typeof tiktokSettings>;

const MINUTE_MS = 60 * 1000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

export const tiktokPolling = { pollIntervalMs: 30_000, giveUpAfterMs: 30 * MINUTE_MS };

export const TIKTOK_SCOPES = ['user.info.basic', 'video.publish'] as const;

function perMinute(bucket: string, capacity: number): RateLimitSpec {
  return { scope: 'account', bucket, capacity, refillPerHour: capacity * 60, costPerPost: 1 };
}

export const tiktokManifest: ProviderManifest<TiktokSettings> = {
  id: 'tiktok',
  apiVersion: { version: 'v2' },
  availability: { state: 'experimental', caveatKey: 'tiktok_private_until_audit' },
  auth: {
    connect: 'redirect',
    kind: 'oauth',
    refresh: 'rotating',
    accessTtlMs: 2 * HOUR_MS,
    refreshTtlMs: 180 * DAY_MS,
    warnLeadMs: HOUR_MS / 2,
    scopes: TIKTOK_SCOPES,
  },
  registration: {
    kind: 'client_secret',
    clientIdLabel: 'tiktok client key',
    clientIdPattern: /^[A-Za-z0-9]{1,64}$/,
    stdin: [{ secret: 'client_secret', env: 'TIKTOK_CLIENT_SECRET' }],
  },
  postTypes: [
    {
      id: 'video',
      delivery: 'api',
      steps: [
        { id: 'init', effect: 'private' },
        { id: 'upload', effect: 'public' },
      ],
      text: [{ counting: 'utf16', max: 2_200 }],
      media: {
        minCount: 1,
        maxCount: 1,
        video: {
          mimes: ['video/mp4', 'video/quicktime', 'video/webm'],
          maxBytes: 4_000_000_000,
          minDurationMs: 0,
          maxDurationMs: 600_000,
          maxFrameRate: 60,
        },
        mixed: false,
        altText: { supported: false, required: false, maxLength: 0 },
        aiLabel: true,
      },
      async: tiktokPolling,
    },
  ],
  settings: tiktokSettings,
  consentSettings: tiktokConsent,
  cost: { model: 'free' },
  verify: { mode: 'status_by_ref', windowMs: HOUR_MS },
  rateLimits: [
    perMinute('creator_info_minute', 20),
    perMinute('video_init_minute', 6),
    perMinute('status_fetch_minute', 30),
  ],
  concurrency: 1,
  preview: 'vertical-video',
  capabilities: { analytics: false, delete: false },
  egressHosts: ['open.tiktokapis.com', 'open-upload.tiktokapis.com'],
  manualOnly: true,
  setupCaveats: [{ kind: 'trial_access', checked: '2026-12-07' }],
};

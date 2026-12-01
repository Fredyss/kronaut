import type { ProviderManifest } from '@kronaut/core';
import * as z from 'zod';
import { REPLY_THREAD } from '../_kit/items.ts';
import { accountPostType } from './limits.ts';

export const mastodonSettings = z.object({});
export type MastodonSettings = z.infer<typeof mastodonSettings>;

const FIVE_MINUTES_PER_HOUR = 12;
const STEPS = [
  { id: 'upload_media', effect: 'private' },
  { id: 'create_status', effect: 'public' },
] as const;
const TEXT = [{ counting: 'mastodon', max: 500, urlWeight: 23 }] as const;
const ASYNC = { pollIntervalMs: 5_000, giveUpAfterMs: 15 * 60 * 1000 } as const;

export const MASTODON_SCOPES = [
  'read:accounts',
  'read:statuses',
  'write:statuses',
  'write:media',
] as const;

export const mastodonManifest: ProviderManifest<MastodonSettings> = {
  id: 'mastodon',
  apiVersion: { version: '2026-10-26' },
  availability: { state: 'experimental' },
  auth: {
    connect: 'redirect',
    kind: 'oauth',
    refresh: 'none',
    instanceScoped: true,
    warnLeadMs: 0,
    scopes: MASTODON_SCOPES,
  },
  registration: { kind: 'on_demand' },
  postTypes: [
    {
      id: 'post',
      delivery: 'api',
      steps: STEPS,
      text: TEXT,
      media: {
        minCount: 0,
        maxCount: 4,
        image: {
          mimes: [
            'image/png',
            'image/jpeg',
            'image/heic',
            'image/heif',
            'image/webp',
            'image/avif',
          ],
          maxBytes: 16_777_216,
        },
        mixed: false,
        altText: { supported: true, required: false, maxLength: 1_500 },
        aiLabel: false,
      },
      async: ASYNC,
      thread: REPLY_THREAD,
    },
    {
      id: 'video',
      delivery: 'api',
      steps: STEPS,
      text: TEXT,
      media: {
        minCount: 1,
        maxCount: 1,
        video: {
          mimes: ['video/mp4'],
          maxBytes: 103_809_024,
          minDurationMs: 1,
          maxDurationMs: 900_000,
          maxFrameRate: 120,
          maxPixels: 8_294_400,
        },
        mixed: false,
        altText: { supported: true, required: false, maxLength: 1_500 },
        aiLabel: false,
      },
      async: ASYNC,
      thread: REPLY_THREAD,
    },
  ],
  settings: mastodonSettings,
  cost: { model: 'free' },
  verify: { mode: 'list_recent_match', windowMs: 60 * 60 * 1000 },
  rateLimits: [
    {
      scope: 'account',
      bucket: 'api_calls',
      capacity: 300,
      refillPerHour: 300 * FIVE_MINUTES_PER_HOUR,
      costPerPost: 10,
    },
    {
      scope: 'instance',
      bucket: 'ip_calls',
      capacity: 300,
      refillPerHour: 300 * FIVE_MINUTES_PER_HOUR,
      costPerPost: 10,
    },
    {
      scope: 'account',
      bucket: 'media_uploads',
      capacity: 30,
      refillPerHour: 60,
      costPerPost: 4,
    },
  ],
  concurrency: 1,
  preview: 'short-feed',
  capabilities: { analytics: true, delete: false },
  egressHosts: ['*'],
  accountPostType,
};

import type { ProviderManifest } from '@kronaut/core';
import * as z from 'zod';

const FORBIDDEN = /[<>]/;

const TAG_MAX = 100;
const TAGS_MAX = 500;
const TAG_FORBIDDEN = /[<>,]/;
const LATIN_1_END = 0xff;

// YouTube drops these tags without an error, so an approver would see a tag that never goes out.
function isDropped(value: string): boolean {
  return value === '' || (value.length === 1 && value.charCodeAt(0) <= LATIN_1_END);
}

// YouTube counts a separator between two tags, and a tag with a space as if it stood in quotation marks.
function tagsLength(tags: readonly string[]): number {
  const quoted = tags.map((tag) => tag.length + (tag.includes(' ') ? 2 : 0));
  return quoted.reduce((sum, length) => sum + length, Math.max(0, tags.length - 1));
}

const tag = z
  .string()
  .transform((value) => value.normalize('NFC').replace(/\s+/g, ' ').trim())
  .pipe(
    z
      .string()
      .refine((value) => value.length <= TAG_MAX)
      .refine((value) => !TAG_FORBIDDEN.test(value) && !isDropped(value)),
  );

const youtubeSettings = z.object({
  title: z
    .string()
    .transform((title) => title.normalize('NFC'))
    .pipe(
      z
        .string()
        .max(100)
        .refine((title) => !FORBIDDEN.test(title)),
    )
    .optional(),
  privacy: z.enum(['public', 'unlisted', 'private']).default('public'),
  madeForKids: z.boolean().optional(),
  tags: z
    .array(tag)
    .refine((tags) => new Set(tags).size === tags.length)
    .refine((tags) => tagsLength(tags) <= TAGS_MAX)
    .optional(),
});
export type YoutubeSettings = z.infer<typeof youtubeSettings>;

const HOUR_MS = 60 * 60 * 1000;
const UPLOADS_PER_DAY = 100;

export const YOUTUBE_SCOPES = [
  'openid',
  'https://www.googleapis.com/auth/youtube.upload',
  'https://www.googleapis.com/auth/youtube.readonly',
] as const;

export const youtubeManifest: ProviderManifest<YoutubeSettings> = {
  id: 'youtube',
  apiVersion: { version: 'v3' },
  availability: { state: 'experimental' },
  auth: {
    connect: 'redirect',
    kind: 'oauth',
    refresh: 'reusable',
    accessTtlMs: HOUR_MS,
    warnLeadMs: HOUR_MS / 4,
    scopes: YOUTUBE_SCOPES,
  },
  registration: {
    kind: 'client_secret',
    clientIdLabel: 'google client id',
    clientIdPattern: /^[0-9]{1,32}-[a-z0-9]{1,64}\.apps\.googleusercontent\.com$/,
    stdin: [{ secret: 'client_secret', env: 'GOOGLE_CLIENT_SECRET' }],
  },
  postTypes: [
    {
      id: 'video',
      delivery: 'api',
      steps: [{ id: 'upload_video', effect: 'public' }],
      text: [{ counting: 'utf8-bytes', max: 5_000 }],
      forbiddenChars: '<>',
      media: {
        minCount: 1,
        maxCount: 1,
        video: {
          mimes: ['video/mp4'],
          maxBytes: 256_000_000_000,
          minDurationMs: 3_000,
          maxDurationMs: 900_000,
          cover: {
            mimes: ['image/jpeg', 'image/png'],
            maxBytes: 50 * 1024 * 1024,
            shows: [{ width: 16, height: 9 }],
            tall: { maxDurationMs: 180_000, shows: [{ width: 9, height: 16 }] },
            afterwards: true,
          },
        },
        mixed: false,
        altText: { supported: false, required: false, maxLength: 0 },
        aiLabel: true,
      },
    },
  ],
  settings: youtubeSettings,
  requiredSettings: ['title'],
  presetSettings: ['privacy', 'madeForKids'],
  cost: { model: 'free' },
  verify: { mode: 'status_by_ref', windowMs: 6 * HOUR_MS },
  rateLimits: [
    {
      scope: 'app',
      bucket: 'videos_insert_day',
      capacity: UPLOADS_PER_DAY,
      refillPerHour: UPLOADS_PER_DAY / 24,
      costPerPost: 1,
    },
  ],
  concurrency: 1,
  preview: 'pro-feed',
  capabilities: { analytics: true, delete: false },
  analytics: { noDerivedMetrics: true },
  dataRetention: { disconnectedDays: 7, lapsedDays: 30 },
  egressHosts: [
    'accounts.google.com',
    'oauth2.googleapis.com',
    'www.googleapis.com',
    'youtubeanalytics.googleapis.com',
  ],
  setupCaveats: [
    { kind: 'test_mode_token_expiry', checked: '2026-11-30' },
    { kind: 'app_review', checked: '2026-11-30' },
  ],
};

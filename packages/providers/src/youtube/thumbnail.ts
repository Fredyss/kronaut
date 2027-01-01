import {
  type CoverContext,
  type CoverInput,
  type CoverOutcome,
  type ProviderError,
  ProviderFailure,
} from '@kronaut/core';
import type { Temporal } from 'temporal-polyfill';
import * as z from 'zod';
import { bodyText, callJson, isSuccess } from '../_kit/call.ts';
import { retryAfter, send } from '../_kit/http.ts';
import { failureFromBody, nextPacificMidnight, reasonOf } from './errors.ts';
import type { YoutubeCredentials } from './oauth.ts';

const VIDEOS_URL = 'https://www.googleapis.com/youtube/v3/videos';
const THUMBNAILS_URL = 'https://www.googleapis.com/upload/youtube/v3/thumbnails/set';
// A new video may be missing from the list for a moment.
const LISTED_AFTER_MINUTES = 15;
const UPLOAD_MS = 60_000;
const HOUR_MS = 60 * 60 * 1000;
const UNCLEAR_STATUSES: ReadonlySet<number> = new Set([408, 425]);

type Input = CoverInput<YoutubeCredentials>;

const videoList = z.looseObject({
  items: z
    .array(
      z.looseObject({
        status: z.looseObject({ uploadStatus: z.string().optional() }).optional(),
        processingDetails: z.looseObject({ processingStatus: z.string().optional() }).optional(),
      }),
    )
    .optional(),
});
type Video = NonNullable<z.infer<typeof videoList>['items']>[number];

const PROCESSING: CoverOutcome = { kind: 'processing' };
const FAILED: CoverOutcome = { kind: 'no_video', why: 'failed' };

const BY_UPLOAD: ReadonlyMap<string, CoverOutcome> = new Map([
  ['failed', FAILED],
  ['rejected', { kind: 'no_video', why: 'rejected' }],
  ['deleted', { kind: 'no_video', why: 'gone' }],
]);

const REFUSALS: ReadonlyMap<string, CoverOutcome> = new Map([
  ['403/forbidden', { kind: 'refused', why: 'not_allowed' }],
  ['403/insufficientPermissions', { kind: 'refused', why: 'not_allowed' }],
  ['400/invalidImage', { kind: 'refused', why: 'picture' }],
  ['400/mediaBodyRequired', { kind: 'refused', why: 'picture' }],
  ['413/uploadTooLarge', { kind: 'refused', why: 'picture' }],
  ['404/videoNotFound', { kind: 'no_video', why: 'gone' }],
]);

// Null once the video can take its picture.
function waitsFor({ status, processingDetails }: Video): CoverOutcome | null {
  const ended = BY_UPLOAD.get(status?.uploadStatus ?? '');
  if (ended !== undefined) return ended;
  switch (processingDetails?.processingStatus) {
    case 'succeeded':
      return null;
    case 'failed':
      return FAILED;
    case 'processing':
      return PROCESSING;
    default:
      return status?.uploadStatus === 'processed' ? null : PROCESSING;
  }
}

async function readiness(ctx: CoverContext, input: Input): Promise<CoverOutcome | null> {
  const url = new URL(VIDEOS_URL);
  url.searchParams.set('part', 'processingDetails,status');
  url.searchParams.set('id', input.remoteId);
  const headers = { Authorization: `Bearer ${input.credentials.accessToken}` };
  const request = { url, init: { headers }, schema: videoList };
  const { items = [] } = await callJson(ctx, 'none', request, failureFromBody);
  const [video] = items;
  if (video !== undefined) return waitsFor(video);
  const age = ctx.now().since(input.liveSince).total('minutes');
  return age < LISTED_AFTER_MINUTES ? PROCESSING : { kind: 'no_video', why: 'gone' };
}

interface Answer {
  readonly status: number;
  readonly reason: string | undefined;
  readonly headers: Headers;
}

function detailOf({ status, reason }: Pick<Answer, 'status' | 'reason'>): string {
  return reason === undefined ? `http_${status}` : `${status}/${reason}`;
}

function errorOf({ status, reason, headers }: Answer, now: Temporal.Instant): ProviderError {
  const detail = detailOf({ status, reason });
  if (status === 401) return { kind: 'auth_expired' };
  if (reason === 'quotaExceeded')
    return { kind: 'rate_limited', scope: 'app', resetAt: nextPacificMidnight(now) };
  if (status === 429 || reason === 'rateLimitExceeded')
    return { kind: 'rate_limited', scope: 'account', resetAt: retryAfter(headers, now, HOUR_MS) };
  // Any other refusal says that the picture wasn't taken. The tries and the 24 hours end it.
  const refused = status >= 400 && status < 500 && !UNCLEAR_STATUSES.has(status);
  return { kind: refused ? 'transient' : 'ambiguous', detail };
}

async function upload(ctx: CoverContext, input: Input, bytes: Uint8Array): Promise<CoverOutcome> {
  const url = new URL(THUMBNAILS_URL);
  url.searchParams.set('videoId', input.remoteId);
  await ctx.begin();
  const response = await send(ctx, 'public', url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${input.credentials.accessToken}`,
      'Content-Type': input.cover.mime,
    },
    body: bytes,
    timeoutMs: UPLOAD_MS,
  });
  const { status, headers } = response;
  if (isSuccess(status)) return { kind: 'set' };
  const answer = { status, headers, reason: reasonOf(await bodyText(response)) };
  const known = REFUSALS.get(detailOf(answer));
  if (known !== undefined) return known;
  throw new ProviderFailure(errorOf(answer, ctx.now()));
}

export async function setThumbnail(ctx: CoverContext, input: Input): Promise<CoverOutcome> {
  const waits = await readiness(ctx, input);
  if (waits !== null) return waits;
  return await upload(ctx, input, await ctx.picture());
}

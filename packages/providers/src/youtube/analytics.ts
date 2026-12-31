import type {
  AccountMetrics,
  AccountMetricsInput,
  AnalyticsInput,
  AnalyticsResult,
  BaseContext,
} from '@kronaut/core';
import * as z from 'zod';
import { eachChunk, type PostResults } from '../_kit/analytics.ts';
import { callJson } from '../_kit/call.ts';
import { permanent } from '../_kit/failure.ts';
import { channelProfile, listChannels } from './channel.ts';
import { failureFromBody } from './errors.ts';
import { youtubeManifest } from './manifest.ts';
import type { YoutubeCredentials } from './oauth.ts';
import { readWatchTimes } from './watch-time.ts';

const STATS_URL = 'https://www.googleapis.com/youtube/v3/videos:batchGetStats';
const CHUNK = 50;
const API_VERSION = youtubeManifest.apiVersion.version;
const POSTS_API_VERSION = `${API_VERSION}, analytics v2`;
const VIDEO_ID = /^[A-Za-z0-9_-]{1,64}$/;
const DIGITS = /^\d{1,16}$/;

const stats = z.looseObject({
  items: z
    .array(
      z.looseObject({
        id: z.string(),
        statistics: z
          .looseObject({
            viewCount: z.unknown().optional(),
            likeCount: z.unknown().optional(),
            commentCount: z.unknown().optional(),
          })
          .optional(),
      }),
    )
    .optional(),
  summary: z.looseObject({ failedVideoIds: z.array(z.string()).optional() }).optional(),
});

function countOf(value: unknown): number | null {
  if (typeof value !== 'string' || !DIGITS.test(value)) return null;
  const count = Number(value);
  return Number.isSafeInteger(count) ? count : null;
}

async function readChunk(
  ctx: BaseContext,
  token: string,
  ids: readonly string[],
  results: PostResults,
): Promise<void> {
  const url = `${STATS_URL}?part=statistics&id=${ids.join(',')}`;
  const init = { headers: { Authorization: `Bearer ${token}` } };
  const { items, summary } = await callJson(
    ctx,
    'none',
    { url, init, schema: stats },
    failureFromBody,
  );
  const failed = new Set(summary?.failedVideoIds ?? []);
  const byId = new Map((items ?? []).map((item) => [item.id, item.statistics]));
  const read = ids.filter((id) => !failed.has(id) && byId.has(id));
  const watched = await readWatchTimes(ctx, token, read);
  for (const id of read) {
    const statistics = byId.get(id);
    results.ok(id, {
      views: countOf(statistics?.viewCount),
      likes: countOf(statistics?.likeCount),
      comments: countOf(statistics?.commentCount),
      ...watched.byId.get(id),
    });
    if (watched.again !== undefined) results.fail(id, watched.again);
  }
}

export function videoAnalytics(
  ctx: BaseContext,
  input: AnalyticsInput<YoutubeCredentials>,
): Promise<AnalyticsResult> {
  const reading = {
    size: CHUNK,
    isValidId: (id: string) => VIDEO_ID.test(id),
    apiVersion: POSTS_API_VERSION,
  };
  return eachChunk(input.remoteIds, reading, (ids, results) =>
    readChunk(ctx, input.credentials.accessToken, ids, results),
  );
}

export async function channelMetrics(
  ctx: BaseContext,
  input: AccountMetricsInput<YoutubeCredentials>,
): Promise<AccountMetrics> {
  const channels = await listChannels(ctx, input.credentials.accessToken, 'snippet,statistics');
  const channel = channels.find(({ id }) => id === input.account.providerAccountId);
  if (channel === undefined) throw permanent('channel_missing');
  const { statistics } = channel;
  const hidden = statistics?.hiddenSubscriberCount === true;
  return {
    followers: hidden ? null : countOf(statistics?.subscriberCount),
    apiVersion: API_VERSION,
    profile: channelProfile(channel),
  };
}

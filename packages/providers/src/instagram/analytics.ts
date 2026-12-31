import type {
  AccountMetrics,
  AccountMetricsInput,
  AnalyticsInput,
  AnalyticsResult,
  BaseContext,
  PostMetrics,
} from '@kronaut/core';
import * as z from 'zod';
import { countOf, eachPost, type ReadAgain } from '../_kit/analytics.ts';
import { permanent } from '../_kit/failure.ts';
import { graphId } from '../_kit/meta-container-state.ts';
import { graphGet } from '../_kit/meta-graph.ts';
import { extraInsights, type InsightNames, insights } from '../_kit/meta-insights.ts';
import { metaRead } from '../_kit/meta-read.ts';
import { INSTAGRAM_INSIGHTS_SCOPE } from './manifest.ts';
import { GRAPH_VERSION, graphUrl } from './oauth.ts';
import type { InstagramCredentials } from './runtime.ts';

const MEDIA_FIELDS = 'like_count,comments_count';
const STORY_INSIGHTS: InsightNames = {
  views: 'views',
  reach: 'reach',
  shares: 'shares',
  reposts: 'reposts',
};
const POST_INSIGHTS: InsightNames = { ...STORY_INSIGHTS, saved: 'bookmarks' };

// Instagram's reference names no unit; the values are milliseconds (provider facts, "Instagram insights").
const REEL_WATCH_TIME: InsightNames = { ig_reels_avg_watch_time: 'avg_watch_ms' };

const media = z.looseObject({ like_count: z.unknown(), comments_count: z.unknown() });
const account = z.looseObject({ followers_count: z.unknown() });

function readUrl(
  input: AccountMetricsInput<InstagramCredentials>,
  path: string,
  query: Readonly<Record<string, string>>,
): URL {
  return graphUrl(`/${GRAPH_VERSION}/${path}`, {
    ...query,
    access_token: input.credentials.accessToken,
  });
}

async function readMedia(
  ctx: BaseContext,
  input: AnalyticsInput<InstagramCredentials>,
  id: string,
  again: ReadAgain,
): Promise<PostMetrics> {
  if (!graphId.safeParse(id).success) throw permanent('remote_id_invalid');
  const mediaUrl = readUrl(input, id, { fields: MEDIA_FIELDS });
  const counts = await metaRead(() => graphGet(ctx, 'none', mediaUrl, media));
  const basic = { likes: countOf(counts.like_count), comments: countOf(counts.comments_count) };
  if (!input.credentials.scopes.includes(INSTAGRAM_INSIGHTS_SCOPE)) return basic;
  const type = input.postTypes[id];
  const names = type === 'story' ? STORY_INSIGHTS : POST_INSIGHTS;
  const read = (asked: InsightNames) => {
    const url = readUrl(input, `${id}/insights`, { metric: Object.keys(asked).join(',') });
    return metaRead(() => graphGet(ctx, 'none', url, insights));
  };
  const optional = type === 'reel' ? REEL_WATCH_TIME : {};
  const extra = await extraInsights(read, { names, optional }, again);
  return { ...basic, ...extra };
}

export function mediaAnalytics(
  ctx: BaseContext,
  input: AnalyticsInput<InstagramCredentials>,
): Promise<AnalyticsResult> {
  return eachPost(input.remoteIds, (id, again) => readMedia(ctx, input, id, again), GRAPH_VERSION);
}

export async function accountMetrics(
  ctx: BaseContext,
  input: AccountMetricsInput<InstagramCredentials>,
): Promise<AccountMetrics> {
  const url = readUrl(input, 'me', { fields: 'followers_count' });
  const me = await metaRead(() => graphGet(ctx, 'none', url, account));
  return { followers: countOf(me.followers_count), apiVersion: GRAPH_VERSION };
}

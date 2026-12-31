import type { AnalyticsInput, AnalyticsResult, BaseContext, PostMetrics } from '@kronaut/core';
import * as z from 'zod';
import { countOf, eachPost, type ReadAgain } from '../_kit/analytics.ts';
import { permanent } from '../_kit/failure.ts';
import { extraInsights, type InsightNames, insights } from '../_kit/meta-insights.ts';
import { metaRead } from '../_kit/meta-read.ts';
import { graphCall } from './graph.ts';
import { INSIGHTS_SCOPE } from './manifest.ts';
import { GRAPH_VERSION } from './oauth.ts';
import { postId } from './publish.ts';
import { pageOf, readUrl } from './publish-input.ts';
import type { FacebookCredentials } from './runtime.ts';

const FIELDS =
  'shares,reactions.limit(0).summary(total_count),comments.limit(0).summary(total_count)';

const POST_INSIGHTS: InsightNames = {
  post_media_view: 'views',
  post_total_media_view_unique: 'reach',
};
const INSIGHT_QUERY = { metric: Object.keys(POST_INSIGHTS).join(','), period: 'lifetime' };

const summary = z
  .looseObject({ summary: z.looseObject({ total_count: z.unknown() }) })
  .optional()
  .catch(undefined);
const counts = z.looseObject({
  shares: z.looseObject({ count: z.unknown() }).optional().catch(undefined),
  reactions: summary,
  comments: summary,
});

function postMetrics(post: z.infer<typeof counts>): PostMetrics {
  return {
    shares: countOf(post.shares?.count),
    reactions: countOf(post.reactions?.summary.total_count),
    comments: countOf(post.comments?.summary.total_count),
  };
}

function postInsights(ctx: BaseContext, url: URL, again: ReadAgain): Promise<PostMetrics> {
  const read = () => metaRead(() => graphCall(ctx, 'none', { url }, insights));
  return extraInsights(read, { names: POST_INSIGHTS }, again);
}

export async function postAnalytics(
  ctx: BaseContext,
  input: AnalyticsInput<FacebookCredentials>,
): Promise<AnalyticsResult> {
  const page = pageOf(input);
  const granted = input.credentials.scopes?.includes(INSIGHTS_SCOPE) === true;
  return eachPost(
    input.remoteIds,
    async (id, again) => {
      if (!postId.safeParse(id).success) throw permanent('remote_id_unsupported');
      const url = readUrl(page, id, { fields: FIELDS });
      const post = await metaRead(() => graphCall(ctx, 'none', { url }, counts));
      const metrics = postMetrics(post);
      if (!granted) return metrics;
      const extra = readUrl(page, `${id}/insights`, INSIGHT_QUERY);
      return { ...metrics, ...(await postInsights(ctx, extra, again)) };
    },
    GRAPH_VERSION,
  );
}

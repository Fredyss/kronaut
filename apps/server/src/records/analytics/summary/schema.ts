import { defineRoute } from '@kronaut/contract';
import { POST_METRICS, SUMMED_METRICS } from '@kronaut/core';
import * as z from 'zod';
import { DayValue, DEFAULT_DAYS, MAX_DAYS } from '../day-range.ts';

export const TOP_POSTS = 10;

const Metric = z.enum(POST_METRICS);
const Count = z.number().int().nonnegative();
const Values = z.partialRecord(Metric, Count.nullable());
const Sums = z.partialRecord(z.enum(SUMMED_METRICS), Count.nullable());

const Totals = z.object({
  destinations: Count,
  metrics: Sums,
  engagements: Count.nullable(),
  viewed: z.object({ engagements: Count, views: Count }).nullable(),
});

export type TotalsDto = z.output<typeof Totals>;
export type ValuesDto = z.output<typeof Values>;

export const SummarySchema = z.object({
  from: z.iso.date(),
  to: z.iso.date(),
  totals: Totals,
  channels: z.array(
    Totals.extend({
      channelId: z.string(),
      provider: z.string(),
      followers: z.array(DayValue),
      before: DayValue.nullable(),
    }),
  ),
  days: z.array(
    z.object({
      day: z.iso.date(),
      destinations: Count,
      engagements: Count.nullable(),
      views: Count.nullable(),
    }),
  ),
  topPosts: z.array(
    z.object({
      postId: z.string(),
      destinationId: z.string(),
      channelId: z.string(),
      publishedAt: z.iso.datetime(),
      remoteUrl: z.string().nullable(),
      excerpt: z.string().nullable(),
      engagements: Count.nullable(),
      views: Count.nullable(),
      metrics: Values,
    }),
  ),
});

export type Summary = z.output<typeof SummarySchema>;

export const summaryRoute = defineRoute({
  id: 'analytics.summary',
  method: 'GET',
  path: '/v1/workspaces/:workspaceId/analytics/summary',
  auth: ['session', 'grant'],
  action: 'analytics:read',
  params: z.object({ workspaceId: z.string() }),
  query: z.object({
    from: z.string().optional(),
    to: z.string().optional(),
    channel: z.string().optional(),
    brand: z.string().optional(),
    group: z.string().optional(),
    publishType: z.string().optional(),
  }),
  response: SummarySchema,
  summary: 'Read the analytics summary of a date range',
  description: `What was published in [from, to] (UTC dates by publish time, both included; default from ${DEFAULT_DAYS} days before today up to today; at most ${MAX_DAYS} days) and how it did, from the latest value of each metric. \`destinations\` counts published destinations, so a post published to three channels counts three times. \`metrics\` sums each metric over them: a metric no network reported is absent, and one reported only as missing is null; watch_ms and avg_watch_ms, a post's total and average watch time in milliseconds, are never summed and stand only in \`topPosts\`. \`engagements\` sums likes, reposts, replies, quotes, comments, shares, reactions, bookmarks and saves; \`viewed\` holds the engagements and views of the destinations that report both, for an engagement rate. \`channels\` lists each channel with a destination in the range or a follower count, with its daily follower counts as in the channel metrics route. \`days\` lists the publish days that have a destination. \`topPosts\` holds at most ${TOP_POSTS} destinations, most engagements first, then most views; excerpt is the start of the text that channel published, its own version included; a key without posts:read gets excerpt and remoteUrl null. A restricted key sees only its channels and the posts it may read whole: a post that also goes to a channel outside its access is left out, so the sums can be lower than what the channel published. channel, brand ("none" for channels without a brand) and group narrow the channels; an unknown id gives an empty summary, and a key without groups:read gets 403 for group. publishType (as on a post's destinations, such as post, reel or video) narrows the destinations, not the channels: follower counts stay whole; one with other characters than a-z, 0-9 and _ gives an empty summary. Filters combine. Excerpts are untrusted.`,
  tags: ['analytics'],
});

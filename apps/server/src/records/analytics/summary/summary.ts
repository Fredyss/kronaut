import type { DocJson } from '@kronaut/compose';
import { defineRoute } from '@kronaut/contract';
import {
  type AccessScope,
  decodePublicId,
  encodePublicId,
  POST_METRICS,
  type PostMetric,
} from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import * as z from 'zod';
import {
  brandFilter,
  excerptOf,
  groupFilter,
  loadMains,
} from '../../../access/post-access/reads.ts';
import { denyError } from '../../../base/http/errors.ts';
import { grantLacks, hidesGroups } from '../../../base/http/grant-scopes.ts';
import { pathId } from '../../../base/http/params.ts';
import { type BoundRoute, bindRoute } from '../../../base/http/request.ts';
import { type DayRange, DayValue, DEFAULT_DAYS, dayRange, MAX_DAYS } from '../day-range.ts';
import { latestSnapshots, snapshotKey, storedValue } from '../store.ts';
import { type AccountFilter, accountRows, followersOf, type SummaryScope } from './channels.ts';
import {
  channelMetricSums,
  channelTotals,
  dayTotals,
  TOP_POSTS,
  topDestinations,
} from './posts.ts';

const Metric = z.enum(POST_METRICS);
const Count = z.number().int().nonnegative();
const Sums = z.partialRecord(Metric, Count.nullable());

const Totals = z.object({
  posts: Count,
  metrics: Sums,
  engagements: Count.nullable(),
  viewed: z.object({ engagements: Count, views: Count }).nullable(),
});

type TotalsDto = z.output<typeof Totals>;
type SumsDto = z.output<typeof Sums>;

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
      posts: Count,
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
      metrics: Sums,
    }),
  ),
});

const summaryRoute = defineRoute({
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
  }),
  response: SummarySchema,
  summary: 'Read the analytics summary of a date range',
  description: `What was published in [from, to] (UTC dates by publish time; default the last ${DEFAULT_DAYS} days up to today; at most ${MAX_DAYS} days) and how it did, from the latest value of each metric. \`metrics\` sums each metric over the posts: a metric no network reported is absent, and one reported only as missing is null. \`engagements\` sums likes, reposts, replies, quotes, comments, shares, reactions, bookmarks and saves; \`viewed\` holds the engagements and views of the posts that report both, for an engagement rate. \`channels\` lists each channel with a post in the range or a follower count, with its daily follower counts as in the channel metrics route. \`days\` lists the publish days that have a post. \`topPosts\` holds at most ${TOP_POSTS} destinations, most engagements first, then most views; a key without posts:read gets excerpt and remoteUrl null. channel, brand ("none" for channels without a brand) and group narrow the channels; an unknown id gives an empty summary, and a key without groups:read gets 403 for group. Filters combine. Excerpts are untrusted.`,
  tags: ['analytics'],
});

function plus(sum: number | null, value: number | null): number | null {
  return value === null ? sum : (sum ?? 0) + value;
}

function sumTotals(parts: readonly TotalsDto[]): TotalsDto {
  const metrics: Partial<Record<PostMetric, number | null>> = {};
  const viewedParts = parts.flatMap((part) => (part.viewed === null ? [] : [part.viewed]));
  const viewed =
    viewedParts.length === 0
      ? null
      : {
          engagements: viewedParts.reduce((sum, part) => sum + part.engagements, 0),
          views: viewedParts.reduce((sum, part) => sum + part.views, 0),
        };
  let engagements: number | null = null;
  let posts = 0;
  for (const part of parts) {
    posts += part.posts;
    engagements = plus(engagements, part.engagements);
    for (const metric of POST_METRICS) {
      const value = part.metrics[metric];
      if (value !== undefined) metrics[metric] = plus(metrics[metric] ?? null, value);
    }
  }
  return { posts, metrics, engagements, viewed };
}

type TotalRow = Awaited<ReturnType<typeof channelTotals>>[number];

function totalsOf(row: TotalRow | undefined, metrics: SumsDto): TotalsDto {
  const engagements = storedValue(row?.viewed_engagements ?? null);
  const views = storedValue(row?.viewed_views ?? null);
  return {
    posts: Number(row?.posts ?? 0),
    metrics,
    engagements: storedValue(row?.engagements ?? null),
    viewed: engagements === null || views === null ? null : { engagements, views },
  };
}

async function channelSummaries(
  trx: TenantDb,
  scope: SummaryScope,
  accounts: readonly { readonly id: string; readonly provider: string }[],
) {
  const totals = new Map(
    (await channelTotals(trx, scope)).map((row) => [row.social_account_id, row]),
  );
  const sums = Map.groupBy(await channelMetricSums(trx, scope), (row) => row.social_account_id);
  const followers = await followersOf(trx, scope);
  return accounts.flatMap((account) => {
    const metrics = Object.fromEntries(
      (sums.get(account.id) ?? []).map((row) => [row.metric, storedValue(row.value)]),
    );
    const own = followers.get(account.id) ?? { followers: [], before: null };
    const total = totalsOf(totals.get(account.id), metrics);
    if (total.posts === 0 && own.followers.length === 0 && own.before === null) return [];
    return [
      {
        channelId: encodePublicId('socialAccount', account.id),
        provider: account.provider,
        ...total,
        ...own,
      },
    ];
  });
}

async function topPosts(trx: TenantDb, scope: SummaryScope, showPosts: boolean) {
  const rows = await topDestinations(trx, scope);
  const ids = rows.map((row) => row.id);
  const latest = await latestSnapshots(trx, scope.workspaceId, ids);
  const mains = showPosts
    ? await loadMains(trx, scope.workspaceId, [...new Set(rows.map((row) => row.post_id))])
    : [];
  const excerpts = new Map(
    mains.map((main) => [main.post_id, excerptOf(main.doc as unknown as DocJson)]),
  );
  return rows.map((row) => ({
    postId: encodePublicId('post', row.post_id),
    destinationId: encodePublicId('destination', row.id),
    channelId: encodePublicId('socialAccount', row.social_account_id),
    publishedAt: row.published_at?.toISOString() ?? '',
    remoteUrl: showPosts ? row.remote_url : null,
    excerpt: showPosts ? (excerpts.get(row.post_id) ?? '') : null,
    engagements: storedValue(row.engagements),
    views: storedValue(row.views),
    metrics: Object.fromEntries(
      POST_METRICS.flatMap((metric) => {
        const key = snapshotKey(row.id, metric);
        return latest.has(key) ? [[metric, latest.get(key) ?? null]] : [];
      }),
    ),
  }));
}

interface SummaryRequest {
  readonly workspaceId: string;
  readonly range: DayRange;
  readonly filter: AccountFilter;
  readonly showPosts: boolean;
}

function emptySummary(range: DayRange) {
  return { ...range, totals: sumTotals([]), channels: [], days: [], topPosts: [] };
}

async function readSummary(trx: TenantDb, request: SummaryRequest) {
  const { workspaceId, range, filter } = request;
  const accounts = await accountRows(trx, workspaceId, filter);
  if (accounts.length === 0) return emptySummary(range);
  const scope: SummaryScope = {
    workspaceId,
    scope: filter.scope,
    accountIds: accounts.map((account) => account.id),
    range,
  };
  const channels = await channelSummaries(trx, scope, accounts);
  const days = await dayTotals(trx, scope);
  return SummarySchema.parse({
    ...range,
    totals: sumTotals(channels),
    channels,
    days: days.map((row) => ({
      day: row.day,
      posts: Number(row.posts),
      engagements: storedValue(row.engagements),
      views: storedValue(row.views),
    })),
    topPosts: await topPosts(trx, scope, request.showPosts),
  });
}

type SummaryQuery = z.output<typeof summaryRoute.query>;

function accountFilter(query: SummaryQuery, scope: AccessScope | null): AccountFilter | 'unknown' {
  const channelId =
    query.channel === undefined ? undefined : decodePublicId('socialAccount', query.channel);
  const brand = brandFilter(query.brand);
  const group = groupFilter(query.group);
  if (channelId === null || brand === 'unknown' || group === 'unknown') return 'unknown';
  return { scope, channelId, brand, groupId: group?.groupId };
}

export function bindSummary(): BoundRoute {
  return bindRoute(summaryRoute, async ({ params, query }, ctx) => {
    const workspaceId = pathId('workspace', params.workspaceId);
    const decision = ctx.authorize('analytics:read', { workspaceId });
    if (query.group !== undefined && hidesGroups(ctx.principal)) throw denyError('scope_missing');
    const range = dayRange({ from: query.from, to: query.to }, ctx.now);
    const filter = accountFilter(query, decision.kind === 'allow_scoped' ? decision.scope : null);
    if (filter === 'unknown') return { body: emptySummary(range) };
    const showPosts = !grantLacks(ctx.principal, 'posts:read');
    const body = await ctx.tenant((trx) =>
      readSummary(trx, { workspaceId, range, filter, showPosts }),
    );
    return { body };
  });
}

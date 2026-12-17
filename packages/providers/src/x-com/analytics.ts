import type {
  AccountMetrics,
  AccountMetricsInput,
  AnalyticsInput,
  AnalyticsResult,
  BaseContext,
  PostMetrics,
  ProviderError,
} from '@kronaut/core';
import * as z from 'zod';
import { countOf, eachChunk, NOT_FOUND, type PostResults } from '../_kit/analytics.ts';
import { callJson } from '../_kit/call.ts';
import { permanent } from '../_kit/failure.ts';
import { profileOf, readMe, X_ID } from './connect.ts';
import { failureFromBody, problemName } from './errors.ts';
import { xManifest } from './manifest.ts';
import { API_BASE, type XCredentials } from './oauth.ts';

const CHUNK = 100;
const API_VERSION = xManifest.apiVersion.version;
const PROTECTED = 'not-authorized-for-resource';

const publicMetrics = z.looseObject({
  like_count: z.unknown().optional(),
  retweet_count: z.unknown().optional(),
  repost_count: z.unknown().optional(),
  reply_count: z.unknown().optional(),
  quote_count: z.unknown().optional(),
  bookmark_count: z.unknown().optional(),
  impression_count: z.unknown().optional(),
});
type Counts = z.infer<typeof publicMetrics>;
const lookup = z.looseObject({
  data: z
    .array(
      z.looseObject({ id: z.string(), public_metrics: publicMetrics.optional().catch(undefined) }),
    )
    .optional(),
  errors: z
    .array(
      z.looseObject({
        resource_id: z.string().optional(),
        value: z.string().optional(),
        type: z.string().optional(),
      }),
    )
    .optional(),
});
type Problem = NonNullable<z.infer<typeof lookup>['errors']>[number];

function metricsOf(counts: Counts | undefined): PostMetrics {
  return {
    likes: countOf(counts?.like_count),
    reposts: countOf(counts?.retweet_count ?? counts?.repost_count),
    replies: countOf(counts?.reply_count),
    quotes: countOf(counts?.quote_count),
    bookmarks: countOf(counts?.bookmark_count),
    views: countOf(counts?.impression_count),
  };
}

// X's policy treats a post made private like a deleted one: what Kronaut stored about it has to go.
function problemError(entry: Problem): ProviderError {
  const name = problemName(entry.type);
  if (name === 'resource-not-found') return NOT_FOUND;
  if (name === PROTECTED) return { kind: 'permanent', code: 'not_found', detail: PROTECTED };
  return { kind: 'transient', detail: name ?? 'unknown_problem' };
}

async function readChunk(
  ctx: BaseContext,
  token: string,
  ids: readonly string[],
  results: PostResults,
): Promise<void> {
  const url = `${API_BASE}/tweets?ids=${ids.join(',')}&tweet.fields=public_metrics`;
  const { data, errors } = await callJson(
    ctx,
    'none',
    { url, init: { headers: { Authorization: `Bearer ${token}` } }, schema: lookup },
    failureFromBody,
  );
  const found = new Map((data ?? []).map((post) => [post.id, post.public_metrics]));
  const failed = new Map(
    (errors ?? []).map((entry) => [entry.resource_id ?? entry.value, problemError(entry)]),
  );
  for (const id of ids) {
    if (found.has(id)) results.ok(id, metricsOf(found.get(id)));
    else {
      const error = failed.get(id);
      if (error !== undefined) results.fail(id, error);
    }
  }
}

export function postAnalytics(
  ctx: BaseContext,
  input: AnalyticsInput<XCredentials>,
): Promise<AnalyticsResult> {
  const reading = {
    size: CHUNK,
    isValidId: (id: string) => X_ID.test(id),
    apiVersion: API_VERSION,
  };
  return eachChunk(input.remoteIds, reading, (ids, results) =>
    readChunk(ctx, input.credentials.accessToken, ids, results),
  );
}

export async function accountMetrics(
  ctx: BaseContext,
  input: AccountMetricsInput<XCredentials>,
): Promise<AccountMetrics> {
  const user = await readMe(ctx, input.credentials.accessToken, '?user.fields=public_metrics');
  if (user.id !== input.account.providerAccountId) throw permanent('channel_missing');
  return {
    followers: countOf(user.public_metrics?.followers_count),
    apiVersion: API_VERSION,
    profile: profileOf(user),
  };
}

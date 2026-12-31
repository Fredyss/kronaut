import {
  type AnalyticsResult,
  isCreditsDepleted,
  POST_METRICS,
  type PostMetrics,
  type ProviderError,
  stopsAnalytics,
} from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { toProviderFailure } from '@kronaut/providers/failure';
import type { Temporal } from 'temporal-polyfill';
import type { BrokerAnswer, BrokerInput } from '../../base/broker/actions.ts';
import { inWorkspace, type NetworkDeps, networkContext } from '../../broker-steps/network/deps.ts';
import { pullFailure, resumeAt } from './failure-policy.ts';
import { metricValue, READ_MS, sourceOf } from './source.ts';

type Input = BrokerInput<'analytics.post'>;
type Answer = BrokerAnswer<'analytics.post'>;
type PostRead = Extract<Answer, { kind: 'read' }>['posts'][number]['read'];

interface Post {
  readonly destinationId: string;
  readonly remoteId: string;
  readonly postType: string;
}

// The id comes from the broker's own record of the send, not from what the app wrote on the destination.
async function postsOf(trx: TenantDb, input: Input): Promise<Post[]> {
  const rows = await trx
    .selectFrom('destination_sends')
    .select(['destination_id', 'remote_id', 'publish_type'])
    .where('workspace_id', '=', input.workspaceId)
    .where('social_account_id', '=', input.accountId)
    .where('destination_id', 'in', input.destinationIds)
    .where('position', '=', 0)
    .where('state', '=', 'confirmed')
    .execute();
  return rows.flatMap(({ destination_id, remote_id, publish_type }) =>
    remote_id === null
      ? []
      : [{ destinationId: destination_id, remoteId: remote_id, postType: publish_type }],
  );
}

function valuesOf(metrics: PostMetrics): PostMetrics {
  return Object.fromEntries(
    POST_METRICS.filter((metric) => Object.hasOwn(metrics, metric)).map((metric) => [
      metric,
      metricValue(metrics[metric]),
    ]),
  );
}

function failedRead(error: ProviderError, now: Temporal.Instant): PostRead {
  if (stopsAnalytics(error)) return { kind: 'paused', until: resumeAt(now, error) };
  if (error.kind === 'permanent' && error.code === 'not_found') return { kind: 'missing' };
  return { kind: 'failed', outcome: pullFailure(error) };
}

// A provider may read only part of the batch to stay in its budget; the rest stays due. A post with numbers and a passing failure lacks a part of them.
function readOf(result: AnalyticsResult, remoteId: string, now: Temporal.Instant): PostRead | null {
  const failed = result.failed ?? {};
  const error = Object.hasOwn(failed, remoteId) ? failed[remoteId] : undefined;
  if (Object.hasOwn(result.posts, remoteId)) {
    const metrics = valuesOf(result.posts[remoteId] ?? {});
    return { kind: 'metrics', metrics, ...(error?.kind === 'transient' ? { again: true } : {}) };
  }
  return error === undefined ? null : failedRead(error, now);
}

function failedRequest(error: ProviderError, now: Temporal.Instant): Answer {
  if (!stopsAnalytics(error)) return { kind: 'failed', outcome: pullFailure(error) };
  return {
    kind: 'paused',
    until: resumeAt(now, error),
    reason: error.kind,
    wholeChannel: isCreditsDepleted(error),
  };
}

export async function readPosts(
  deps: NetworkDeps,
  input: Input,
  signal: AbortSignal,
): Promise<Answer> {
  const { source, posts } = await inWorkspace(deps, input.workspaceId, async (trx) => ({
    source: await sourceOf(trx, deps, input),
    posts: await postsOf(trx, input),
  }));
  if (source === 'unreadable') return { kind: 'unreadable' };
  const { analytics } = source?.entry.runtime ?? {};
  if (source === null || analytics === undefined || posts.length === 0) return { kind: 'skipped' };
  const remoteIds = [...new Set(posts.map((post) => post.remoteId))];
  const postTypes = Object.fromEntries(posts.map((post) => [post.remoteId, post.postType]));
  try {
    const result = await analytics(networkContext(deps, source.entry, signal, READ_MS), {
      ...source.input,
      remoteIds,
      postTypes,
    });
    return {
      kind: 'read',
      apiVersion: result.apiVersion,
      posts: posts.flatMap(({ destinationId, remoteId }) => {
        const read = readOf(result, remoteId, deps.now());
        return read === null ? [] : [{ destinationId, read }];
      }),
    };
  } catch (err) {
    return failedRequest(toProviderFailure(err, 'none').error, deps.now());
  }
}

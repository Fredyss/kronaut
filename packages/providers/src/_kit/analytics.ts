import {
  type AnalyticsResult,
  isProviderFailure,
  type PostMetrics,
  type ProviderError,
  ProviderFailure,
  stopsAnalytics,
} from '@kronaut/core';
import * as z from 'zod';
import { toProviderFailure } from './failure.ts';

const count = z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER);

export function countOf(value: unknown): number | null {
  return count.safeParse(value).data ?? null;
}

export const NOT_FOUND: ProviderError = { kind: 'permanent', code: 'not_found' };

// A failed request says nothing about any one post: a permanent error here would end every post's pulls, and a 404 would wipe their metrics.
export function requestFailure(error: unknown): unknown {
  if (!isProviderFailure(error)) return error;
  const failure = error.error;
  if (failure.kind !== 'permanent' || stopsAnalytics(failure)) return error;
  return new ProviderFailure({ kind: 'transient', detail: failure.detail ?? failure.code });
}

export class PostResults {
  readonly #posts = new Map<string, PostMetrics>();
  readonly #failed = new Map<string, ProviderError>();

  ok(remoteId: string, metrics: PostMetrics): void {
    this.#posts.set(remoteId, metrics);
  }

  fail(remoteId: string, error: ProviderError): void {
    this.#failed.set(remoteId, error);
  }

  // A rate limit, a dead token or spent credits stops the whole channel, so it must not hide behind one post.
  catch(remoteIds: readonly string[], error: unknown): void {
    const failure = toProviderFailure(error, 'none');
    if (stopsAnalytics(failure.error)) throw failure;
    for (const remoteId of remoteIds) this.fail(remoteId, failure.error);
  }

  result(apiVersion: string): AnalyticsResult {
    return {
      posts: Object.fromEntries(this.#posts),
      ...(this.#failed.size === 0 ? {} : { failed: Object.fromEntries(this.#failed) }),
      apiVersion,
    };
  }
}

export async function eachPost(
  remoteIds: readonly string[],
  read: (remoteId: string) => Promise<PostMetrics>,
  apiVersion: string,
): Promise<AnalyticsResult> {
  const results = new PostResults();
  for (const remoteId of new Set(remoteIds)) {
    try {
      results.ok(remoteId, await read(remoteId));
    } catch (error) {
      results.catch([remoteId], error);
    }
  }
  return results.result(apiVersion);
}

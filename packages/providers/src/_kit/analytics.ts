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

// A duration may come as a fraction of the network's unit; only whole milliseconds are stored.
export function wholeOf(value: unknown, factor = 1): number | null {
  return typeof value === 'number' ? countOf(Math.round(value * factor)) : null;
}

export const NOT_FOUND: ProviderError = { kind: 'permanent', code: 'not_found' };

// A failed request says nothing about any one post: a permanent error here would end every post's pulls, and a 404 would wipe their metrics.
function requestFailure(error: unknown): unknown {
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

  has(remoteId: string): boolean {
    return this.#posts.has(remoteId) || this.#failed.has(remoteId);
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

// For numbers that are right but lack a part another try can bring: they are kept, and the post is read again.
export type ReadAgain = (error: ProviderError) => void;

export async function eachPost(
  remoteIds: readonly string[],
  read: (remoteId: string, again: ReadAgain) => Promise<PostMetrics>,
  apiVersion: string,
): Promise<AnalyticsResult> {
  const results = new PostResults();
  for (const remoteId of new Set(remoteIds)) {
    try {
      results.ok(remoteId, await read(remoteId, (error) => results.fail(remoteId, error)));
    } catch (error) {
      results.catch([remoteId], error);
    }
  }
  return results.result(apiVersion);
}

const NOT_IN_RESPONSE: ProviderError = { kind: 'transient', detail: 'not_in_response' };

export interface ChunkReading {
  readonly size: number;
  readonly isValidId: (remoteId: string) => boolean;
  readonly apiVersion: string;
}

// A post missing from an answer is not proof it is gone (it can be briefly absent or still processing), so it is retried until the attempt cap ends it.
export async function eachChunk(
  remoteIds: readonly string[],
  reading: ChunkReading,
  readChunk: (ids: readonly string[], results: PostResults) => Promise<void>,
): Promise<AnalyticsResult> {
  const results = new PostResults();
  const valid: string[] = [];
  for (const id of new Set(remoteIds)) {
    if (reading.isValidId(id)) valid.push(id);
    else results.fail(id, { kind: 'permanent', code: 'remote_id_invalid' });
  }
  for (let start = 0; start < valid.length; start += reading.size) {
    const ids = valid.slice(start, start + reading.size);
    try {
      await readChunk(ids, results);
      for (const id of ids) if (!results.has(id)) results.fail(id, NOT_IN_RESPONSE);
    } catch (error) {
      results.catch(ids, requestFailure(error));
    }
  }
  return results.result(reading.apiVersion);
}

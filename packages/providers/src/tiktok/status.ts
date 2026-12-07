import type { BaseContext, ProviderError } from '@kronaut/core';
import type { Temporal } from 'temporal-polyfill';
import * as z from 'zod';
import { callApi } from './api.ts';
import { safeCode } from './errors.ts';

const postId = z.union([
  z.string().regex(/^\d{1,32}$/),
  z.number().int().nonnegative().transform(String),
]);

const statusReply = z.looseObject({
  status: z.string(),
  fail_reason: z.string().optional(),
  publicaly_available_post_id: z.array(postId).optional(),
  uploaded_bytes: z.number().int().nonnegative().optional(),
});

export type PublishStatus =
  | { readonly kind: 'complete'; readonly postId?: string }
  | { readonly kind: 'uploading'; readonly uploadedBytes?: number }
  | { readonly kind: 'processing' }
  | { readonly kind: 'failed'; readonly reason: string };

export async function fetchStatus(
  ctx: BaseContext,
  token: string,
  publishId: string,
): Promise<PublishStatus> {
  const reply = await callApi(ctx, 'none', {
    path: '/post/publish/status/fetch/',
    token,
    body: { publish_id: publishId },
    schema: statusReply,
  });
  switch (reply.status) {
    case 'PUBLISH_COMPLETE': {
      const [id] = reply.publicaly_available_post_id ?? [];
      return id === undefined ? { kind: 'complete' } : { kind: 'complete', postId: id };
    }
    case 'PROCESSING_UPLOAD':
      return reply.uploaded_bytes === undefined
        ? { kind: 'uploading' }
        : { kind: 'uploading', uploadedBytes: reply.uploaded_bytes };
    case 'FAILED':
      return { kind: 'failed', reason: safeCode(reply.fail_reason) ?? 'unknown' };
    default:
      return { kind: 'processing' };
  }
}

export const RETRYABLE_REASON = 'internal';

export function failedPublish(reason: string, now: Temporal.Instant): ProviderError {
  if (reason === RETRYABLE_REASON) return { kind: 'transient', detail: `failed/${reason}` };
  if (reason === 'spam_risk_too_many_posts')
    return { kind: 'rate_limited', scope: 'account', resetAt: now.add({ hours: 24 }) };
  if (reason === 'auth_removed') return { kind: 'auth_revoked' };
  return { kind: 'permanent', code: reason === 'unknown' ? 'publish_failed' : reason };
}

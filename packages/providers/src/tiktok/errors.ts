import type { ProviderError, StepEffect } from '@kronaut/core';
import type { Temporal } from 'temporal-polyfill';
import { retryAfter } from '../_kit/http.ts';
import { failureForStatus } from '../_kit/status-failure.ts';

const MINUTE_MS = 60_000;
const CODE = /^[a-z_]{1,64}$/;

const PERMANENT_CODES: ReadonlySet<string> = new Set([
  'invalid_param',
  'spam_risk_user_banned_from_posting',
  'unaudited_client_can_only_post_to_private_accounts',
  'privacy_level_option_mismatch',
  'invalid_publish_id',
  'token_not_authorized_for_specified_publish_id',
]);

export interface ApiReply {
  readonly status: number;
  readonly headers: Headers;
  readonly code: string | undefined;
}

export function safeCode(value: unknown): string | undefined {
  return typeof value === 'string' && CODE.test(value) ? value : undefined;
}

function knownError(
  code: string,
  reply: ApiReply,
  now: Temporal.Instant,
): ProviderError | undefined {
  switch (code) {
    case 'access_token_invalid':
      return { kind: 'auth_expired' };
    case 'scope_not_authorized':
      return { kind: 'auth_revoked' };
    case 'rate_limit_exceeded':
      return {
        kind: 'rate_limited',
        scope: 'account',
        resetAt: retryAfter(reply.headers, now, MINUTE_MS),
      };
    case 'spam_risk_too_many_posts':
      return { kind: 'rate_limited', scope: 'account', resetAt: now.add({ hours: 24 }) };
    case 'reached_active_user_cap':
      return { kind: 'rate_limited', scope: 'app', resetAt: now.add({ hours: 24 }) };
    case 'url_ownership_unverified':
      return { kind: 'app_config', code };
    default:
      return PERMANENT_CODES.has(code) ? { kind: 'permanent', code } : undefined;
  }
}

export function apiError(
  reply: ApiReply,
  effect: StepEffect,
  now: Temporal.Instant,
): ProviderError {
  const { status, code } = reply;
  const detail = code === undefined ? `http_${status}` : `${status}/${code}`;
  if (effect === 'public') return { kind: 'ambiguous', detail };
  const known = code === undefined ? undefined : knownError(code, reply, now);
  if (known !== undefined) return known;
  if (status >= 200 && status <= 299)
    return { kind: 'permanent', code: 'unexpected_error', detail };
  return failureForStatus(status, effect, {
    rateLimited: () => knownError('rate_limit_exceeded', reply, now) ?? { kind: 'transient' },
    publicRefusals: [],
    serverDetail: detail,
  });
}

import { type ProviderError, ProviderFailure } from '@kronaut/core';
import type { Temporal } from 'temporal-polyfill';
import * as z from 'zod';
import type { BodyFailure } from '../_kit/call.ts';
import type { PublicRefusal } from '../_kit/public-refusal.ts';
import { failureForStatus } from '../_kit/status-failure.ts';

export const PACIFIC = 'America/Los_Angeles';
const REASON = /^[A-Za-z]{1,64}$/;
const REJECTION_STATUSES: ReadonlySet<number> = new Set([400, 401, 403]);
const PERMANENT_REASONS: ReadonlySet<string> = new Set([
  'invalidTitle',
  'invalidDescription',
  'invalidTags',
  'invalidCategoryId',
  'mediaBodyRequired',
  'youtubeSignupRequired',
  'forbidden',
  'forbiddenPrivacySetting',
  'insufficientPermissions',
]);

const PASSING_REASONS: ReadonlySet<string> = new Set([
  'rateLimitExceeded',
  'userRateLimitExceeded',
  'concurrentLimitExceeded',
  'servingLimitExceeded',
]);

const PUBLIC_REFUSALS: readonly PublicRefusal[] = [
  {
    kind: 'rate_limited',
    status: 403,
    code: 'quotaExceeded',
    basis: {
      kind: 'resend_rechecks',
      fact: 'pf:409; the resend queries the session first (pf:395)',
    },
  },
  {
    kind: 'rate_limited',
    status: 400,
    code: 'uploadLimitExceeded',
    basis: {
      kind: 'resend_rechecks',
      fact: 'pf:407; the resend queries the session first (pf:395)',
    },
  },
];

const envelope = z.looseObject({
  error: z.looseObject({
    errors: z.array(z.looseObject({ reason: z.string().optional() })).optional(),
  }),
});

export function nextPacificMidnight(now: Temporal.Instant): Temporal.Instant {
  return now
    .toZonedDateTimeISO(PACIFIC)
    .toPlainDate()
    .add({ days: 1 })
    .toZonedDateTime(PACIFIC)
    .toInstant();
}

function snakeCase(reason: string): string {
  return reason.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);
}

export function reasonOf(text: string): string | undefined {
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return undefined;
  }
  const reason = envelope.safeParse(body).data?.error.errors?.[0]?.reason;
  return reason !== undefined && REASON.test(reason) ? reason : undefined;
}

function rejection(
  status: number,
  reason: string | undefined,
  now: Temporal.Instant,
): ProviderError | undefined {
  if (reason === undefined || !REJECTION_STATUSES.has(status)) return undefined;
  if (status === 403 && reason === 'quotaExceeded')
    return { kind: 'rate_limited', scope: 'app', resetAt: nextPacificMidnight(now) };
  if (status === 400 && reason === 'uploadLimitExceeded')
    return { kind: 'rate_limited', scope: 'account', resetAt: nextPacificMidnight(now) };
  if (PERMANENT_REASONS.has(reason))
    return { kind: 'permanent', code: snakeCase(reason), detail: `${status}/${reason}` };
  return undefined;
}

export const failureFromBody: BodyFailure = ({ status }, text, effect, now) => {
  const reason = reasonOf(text);
  const detail = reason === undefined ? `http_${status}` : `${status}/${reason}`;
  return new ProviderFailure(
    failureForStatus(status, effect, {
      known: () => rejection(status, reason, now),
      publicRefusals: PUBLIC_REFUSALS,
      networkCode: reason,
      rateLimited: () => ({ kind: effect === 'public' ? 'ambiguous' : 'transient', detail }),
      unauthorized: () =>
        effect === 'public' ? { kind: 'ambiguous', detail } : { kind: 'auth_expired' },
      serverDetail: detail,
    }),
  );
};

// Google answers a short rate limit with 403, like a spent quota or an API that is switched off; only the reason tells them apart.
export const failureOnRead: BodyFailure = (response, text, effect, now) => {
  const reason = reasonOf(text);
  return response.status === 403 && reason !== undefined && PASSING_REASONS.has(reason)
    ? new ProviderFailure({ kind: 'transient', detail: `403/${reason}` })
    : failureFromBody(response, text, effect, now);
};

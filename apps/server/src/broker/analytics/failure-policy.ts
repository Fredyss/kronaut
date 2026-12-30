import { type ByKind, byKind, isCreditsDepleted, type ProviderError, toDate } from '@kronaut/core';
import { Temporal } from 'temporal-polyfill';
import type { BrokerAnswer } from '../../base/broker/actions.ts';

const MAX_DEFER_HOURS = 3;
const CREDITS_DEFER_HOURS = 24;

type Outcome = 'transient' | 'done';
type DeadGrant = 'auth_revoked' | 'auth_expired';

const PULL_FAILURE: ByKind<Outcome> = {
  permanent: () => 'done',
  transient: () => 'transient',
  ambiguous: () => 'transient',
  duplicate: () => 'transient',
  rate_limited: () => 'transient',
  auth_expired: () => 'transient',
  auth_revoked: () => 'transient',
  app_config: () => 'transient',
};

const FOLLOWER_FAILURE: ByKind<Outcome | 'paused'> = {
  rate_limited: () => 'paused',
  permanent: (error) => (isCreditsDepleted(error) ? 'paused' : 'done'),
  transient: () => 'transient',
  ambiguous: () => 'done',
  duplicate: () => 'done',
  auth_expired: () => 'done',
  auth_revoked: () => 'done',
  app_config: () => 'done',
};

// Only failures that prove the grant or the channel gone; an expired access token is the refresh path's call, and an unknown 4xx or schema drift can hit every channel at once.
const DEAD_GRANT: ByKind<DeadGrant | null> = {
  auth_revoked: () => 'auth_revoked',
  permanent: (error) => (error.code === 'channel_missing' ? 'auth_revoked' : null),
  transient: () => null,
  ambiguous: () => null,
  duplicate: () => null,
  rate_limited: () => null,
  auth_expired: () => null,
  app_config: () => null,
};

function rateLimitResume(now: Temporal.Instant, resetAt: Temporal.Instant): Date {
  const floor = now.add({ minutes: 15 });
  const ceiling = now.add({ hours: MAX_DEFER_HOURS });
  const reset = Temporal.Instant.compare(resetAt, ceiling) < 0 ? resetAt : ceiling;
  return toDate(Temporal.Instant.compare(reset, floor) > 0 ? reset : floor);
}

export function resumeAt(now: Temporal.Instant, error: ProviderError): string {
  const inAnHour = () => toDate(now.add({ hours: 1 }));
  const at = byKind(error, {
    rate_limited: ({ resetAt }) => rateLimitResume(now, resetAt),
    permanent: (failed) =>
      isCreditsDepleted(failed) ? toDate(now.add({ hours: CREDITS_DEFER_HOURS })) : inAnHour(),
    transient: inAnHour,
    ambiguous: inAnHour,
    duplicate: inAnHour,
    auth_expired: inAnHour,
    auth_revoked: inAnHour,
    app_config: inAnHour,
  });
  return at.toISOString();
}

export function pullFailure(error: ProviderError): Outcome {
  return byKind(error, PULL_FAILURE);
}

export function followerFailure(
  error: ProviderError,
  now: Temporal.Instant,
): Extract<BrokerAnswer<'analytics.account'>, { kind: 'failed' | 'paused' }> {
  const outcome = byKind(error, FOLLOWER_FAILURE);
  if (outcome === 'paused') return { kind: 'paused', until: resumeAt(now, error) };
  return { kind: 'failed', outcome };
}

export function deadGrant(error: ProviderError): DeadGrant | null {
  return byKind(error, DEAD_GRANT);
}

import { type ByKind, byKind, isCreditsDepleted, type ProviderError, toDate } from '@kronaut/core';
import { Temporal } from 'temporal-polyfill';
import type { DeadGrant } from './source.ts';

const MAX_DEFER_HOURS = 3;
const CREDITS_DEFER_HOURS = 24;

export type PullOutcome = 'advance' | 'transient' | 'done';

type FollowerFailure = 'defer' | 'count' | 'check';

const PULL_FAILURE: ByKind<PullOutcome> = {
  permanent: () => 'done',
  transient: () => 'transient',
  ambiguous: () => 'transient',
  duplicate: () => 'transient',
  rate_limited: () => 'transient',
  auth_expired: () => 'transient',
  auth_revoked: () => 'transient',
  app_config: () => 'transient',
};

const FOLLOWER_FAILURE: ByKind<FollowerFailure> = {
  rate_limited: () => 'defer',
  permanent: (error) => (isCreditsDepleted(error) ? 'defer' : 'check'),
  transient: () => 'count',
  ambiguous: () => 'check',
  duplicate: () => 'check',
  auth_expired: () => 'check',
  auth_revoked: () => 'check',
  app_config: () => 'check',
};

// Only failures that prove the grant or the channel gone; an expired access token is the refresh path's call, and an unknown 4xx or schema drift can hit every channel at once.
const DEAD_GRANT: ByKind<DeadGrant['incident'] | null> = {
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

export function resumeAt(now: Temporal.Instant, error: ProviderError | null): Date {
  const inAnHour = () => toDate(now.add({ hours: 1 }));
  if (error === null) return inAnHour();
  return byKind(error, {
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
}

export function pullFailure(error: ProviderError): PullOutcome {
  return byKind(error, PULL_FAILURE);
}

export function followerFailure(error: ProviderError | null): FollowerFailure {
  return error === null ? 'check' : byKind(error, FOLLOWER_FAILURE);
}

export function deadGrant(error: ProviderError): DeadGrant['incident'] | null {
  return byKind(error, DEAD_GRANT);
}

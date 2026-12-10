import { Temporal } from 'temporal-polyfill';
import { describe, expect, it } from 'vitest';
import { stopsAnalytics } from './provider-analytics.ts';
import type { ProviderError } from './provider-error.ts';

const resetAt = Temporal.Instant.from('2026-12-09T12:00:00Z');

const CASES: readonly (readonly [ProviderError, boolean])[] = [
  [{ kind: 'rate_limited', scope: 'app', resetAt }, true],
  [{ kind: 'auth_expired' }, true],
  [{ kind: 'auth_revoked' }, true],
  [{ kind: 'app_config', code: 'suspended' }, true],
  [{ kind: 'permanent', code: 'credits_depleted' }, true],
  [{ kind: 'permanent', code: 'not_found' }, false],
  [{ kind: 'transient' }, false],
  [{ kind: 'ambiguous' }, false],
  [{ kind: 'duplicate' }, false],
];

describe('stopsAnalytics', () => {
  it.each(CASES)('%o stops the channel: %s', (error, stops) => {
    expect(stopsAnalytics(error)).toBe(stops);
  });
});

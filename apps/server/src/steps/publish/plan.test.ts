import { Temporal } from 'temporal-polyfill';
import { describe, expect, it } from 'vitest';
import { notSent, type PlanFacts, plan, retry } from './plan.ts';

const NOW = Temporal.Instant.from('2026-11-02T09:00:00Z');

function facts(afterPublic: boolean): PlanFacts {
  return {
    afterPublic,
    attemptCount: 1,
    deadlineAt: NOW.add({ hours: 1 }),
    now: NOW,
    random: (min) => min,
    asyncElapsedMs: null,
    asyncGiveUpAfterMs: null,
  };
}

describe('plan', () => {
  it('cancels only while nothing was sent', () => {
    expect(plan({ kind: 'canceled' }, facts(false))).toMatchObject({
      state: 'canceled',
      reason: 'user_canceled',
    });
    expect(plan({ kind: 'canceled' }, facts(true))).toMatchObject({
      state: 'verifying',
      reason: 'ambiguous_response',
      outcome: 'unconfirmed',
    });
  });

  it('retries after the public mark only with a proof that nothing was sent', () => {
    const after = facts(true);
    // @ts-expect-error a retry after the public mark needs a not-sent proof
    expect(retry('transient_error', 'retry_not_sent', after).state).toBe('retry_wait');
    expect(
      retry('transient_error', 'retry_not_sent', notSent(after, 'provider_refused')),
    ).toMatchObject({ state: 'retry_wait', reason: 'transient_error' });
    const before = { ...after, afterPublic: false } as const;
    expect(retry('transient_error', 'retry_not_sent', before).state).toBe('retry_wait');
  });
});

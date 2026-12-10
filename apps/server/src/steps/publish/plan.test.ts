import { Temporal } from 'temporal-polyfill';
import { describe, expect, it } from 'vitest';
import { type PlanFacts, plan, refusedByProvider, retry } from './plan.ts';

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
    const unproven = () => retry('transient_error', 'retry_not_sent', after);
    // @ts-expect-error an ambiguous failure is no proof that nothing was sent
    const ambiguous = () => refusedByProvider(after, { kind: 'ambiguous' });
    const forged = () =>
      retry('transient_error', 'retry_not_sent', {
        ...after,
        // @ts-expect-error only plan.ts mints the proof that nothing was sent
        notSent: 'verified_absent',
      });
    expect([typeof unproven, typeof ambiguous, typeof forged]).toEqual([
      'function',
      'function',
      'function',
    ]);
    expect(
      retry(
        'transient_error',
        'retry_not_sent',
        refusedByProvider(after, { kind: 'transient', detail: 'reset' }),
      ),
    ).toMatchObject({ state: 'retry_wait', reason: 'transient_error' });
    const before = { ...after, afterPublic: false } as const;
    expect(retry('transient_error', 'retry_not_sent', before).state).toBe('retry_wait');
  });
});

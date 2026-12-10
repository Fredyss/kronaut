import { Temporal } from 'temporal-polyfill';
import { describe, expect, it } from 'vitest';
import { type Witnessed, witness } from './evidence.ts';
import {
  type PlanFacts,
  plan,
  recordedRefusal,
  refusedByProvider,
  retry,
  verifiedAbsent,
} from './plan.ts';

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
    const ambiguousError = witness({ kind: 'ambiguous' } as const, 'publish_error');
    // @ts-expect-error an ambiguous failure is no proof that nothing was sent
    const ambiguous = () => refusedByProvider(after, ambiguousError);
    // @ts-expect-error a refusal nobody witnessed is no proof either
    const unwitnessed = () => refusedByProvider(after, { kind: 'transient' });
    // @ts-expect-error a failure enters the plan only as a witnessed one
    const failure = () => plan({ kind: 'failure', error: { kind: 'transient' } }, after);
    // @ts-expect-error an absent result nobody witnessed proves nothing
    const absent = () => verifiedAbsent(after, { kind: 'absent' });
    const forged = () =>
      retry('transient_error', 'retry_not_sent', {
        ...after,
        // @ts-expect-error only plan.ts mints the proof that nothing was sent
        notSent: 'verified_absent',
      });
    const refused = [unproven, ambiguous, unwitnessed, failure, absent, forged];
    expect(refused.map((call) => typeof call)).toEqual(Array(6).fill('function'));
    const transient = witness({ kind: 'transient' } as const, 'publish_error');
    expect(
      retry('transient_error', 'retry_not_sent', refusedByProvider(after, transient)),
    ).toMatchObject({ state: 'retry_wait', reason: 'transient_error' });
    expect(plan({ kind: 'failure', error: transient }, after)).toMatchObject({
      state: 'retry_wait',
    });
    expect(
      retry(
        'absent_verified',
        'verify_absent',
        verifiedAbsent(after, witness({ kind: 'absent' }, 'verify_answer')),
      ),
    ).toMatchObject({ state: 'retry_wait' });
    expect(
      plan({ kind: 'failure', error: witness({ kind: 'ambiguous' }, 'publish_error') }, after)
        .state,
    ).toBe('verifying');
    const before = { ...after, afterPublic: false } as const;
    expect(
      retry('transient_error', 'retry_not_sent', refusedByProvider(before, transient)).state,
    ).toBe('retry_wait');
    expect(retry('transient_error', 'retry_not_sent', before).state).toBe('retry_wait');
  });

  it('refuses evidence that only a cast or a copy made witnessed', () => {
    const after = facts(true);
    const cast = { kind: 'transient' } as Witnessed<{ readonly kind: 'transient' }>;
    const real = witness({ kind: 'ambiguous' } as const, 'publish_error');
    const relabeled = { ...real, kind: 'transient' } as const;
    const absent = { kind: 'absent' } as Witnessed<{ readonly kind: 'absent' }>;
    expect(() => refusedByProvider(after, cast)).toThrow(/not witnessed/);
    expect(() => plan({ kind: 'failure', error: cast }, after)).toThrow(/not witnessed/);
    expect(() => plan({ kind: 'failure', error: relabeled }, after)).toThrow(/not witnessed/);
    expect(() => verifiedAbsent(after, absent)).toThrow(/not witnessed/);
    expect(plan({ kind: 'failure', error: cast }, facts(false)).state).toBe('retry_wait');
  });

  it('refuses witnessed evidence of the wrong kind, and witnessed evidence cannot change', () => {
    const after = facts(true);
    const ambiguous = witness({ kind: 'ambiguous' } as const, 'publish_error');
    const asRefusal = ambiguous as unknown as Witnessed<{ readonly kind: 'transient' }>;
    const asAbsent = ambiguous as unknown as Witnessed<{ readonly kind: 'absent' }>;
    const sent = witness({ outcome: 'ok' } as const, 'recorded_attempt');
    const asRecorded = sent as unknown as Witnessed<{ readonly outcome: 'rate_limited' }>;
    expect(() => refusedByProvider(after, asRefusal)).toThrow(/does not show/);
    expect(() => verifiedAbsent(after, asAbsent)).toThrow(/does not show/);
    expect(() => recordedRefusal(after, asRecorded)).toThrow(/does not show/);
    expect(() => Object.assign(ambiguous, { kind: 'transient' })).toThrow(TypeError);
    expect(plan({ kind: 'failure', error: ambiguous }, after).state).toBe('verifying');
  });

  it('retries a recorded rate limit after the public mark only when the record was witnessed', () => {
    const after = facts(true);
    const recorded = witness({ outcome: 'rate_limited' } as const, 'recorded_attempt');
    expect(retry('rate_limited', 'rate_limited', recordedRefusal(after, recorded)).state).toBe(
      'retry_wait',
    );
    const fromProvider = witness(
      { kind: 'ambiguous', outcome: 'rate_limited' } as const,
      'publish_error',
    );
    expect(() => recordedRefusal(after, fromProvider)).toThrow(/does not show/);
    expect(() => witness(fromProvider, 'recorded_attempt')).toThrow(
      /already witnessed as publish_error/,
    );
    const answered = witness({ kind: 'transient' } as const, 'verify_answer');
    expect(() => refusedByProvider(after, answered)).toThrow(/does not show/);
    const refusal = witness({ kind: 'absent' } as const, 'publish_error');
    expect(() => verifiedAbsent(after, refusal)).toThrow(/does not show/);
    const unrecorded = { outcome: 'rate_limited' } as Witnessed<{
      readonly outcome: 'rate_limited';
    }>;
    expect(() => recordedRefusal(after, unrecorded)).toThrow(/not witnessed/);
  });
});

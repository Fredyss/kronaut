import { Temporal } from 'temporal-polyfill';
import { describe, expect, it } from 'vitest';
import { failedReason, laterItem } from './chain-step.ts';
import {
  type Witnessed,
  witnessPublishError,
  witnessRecordedAttempt,
  witnessVerifyAnswer,
} from './evidence.ts';
import {
  type Plan,
  type PlanFacts,
  plan,
  recordedRefusal,
  refusedByProvider,
  retry,
  verifiedAbsent,
} from './plan.ts';
import { recordedPlan } from './verify/verify-decision.ts';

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
    const ambiguousError = witnessPublishError({ kind: 'ambiguous' } as const);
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
    const transient = witnessPublishError({ kind: 'transient' } as const);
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
        verifiedAbsent(after, witnessVerifyAnswer({ kind: 'absent' })),
      ),
    ).toMatchObject({ state: 'retry_wait' });
    expect(
      plan({ kind: 'failure', error: witnessPublishError({ kind: 'ambiguous' }) }, after).state,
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
    const real = witnessPublishError({ kind: 'ambiguous' } as const);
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
    const ambiguous = witnessPublishError({ kind: 'ambiguous' } as const);
    const asRefusal = ambiguous as unknown as Witnessed<{ readonly kind: 'transient' }>;
    const asAbsent = ambiguous as unknown as Witnessed<{ readonly kind: 'absent' }>;
    const sent = witnessRecordedAttempt({ outcome: 'ok' } as const);
    const asRecorded = sent as unknown as Witnessed<{ readonly outcome: 'rate_limited' }>;
    expect(() => refusedByProvider(after, asRefusal)).toThrow(/does not show/);
    expect(() => verifiedAbsent(after, asAbsent)).toThrow(/does not show/);
    expect(() => recordedRefusal(after, asRecorded)).toThrow(/does not show/);
    expect(() => Object.assign(ambiguous, { kind: 'transient' })).toThrow(TypeError);
    expect(plan({ kind: 'failure', error: ambiguous }, after).state).toBe('verifying');
  });

  it('retries a recorded rate limit after the public mark only when the record was witnessed', () => {
    const after = facts(true);
    const recorded = witnessRecordedAttempt({ outcome: 'rate_limited' } as const);
    expect(retry('rate_limited', 'rate_limited', recordedRefusal(after, recorded)).state).toBe(
      'retry_wait',
    );
    const fromProvider = witnessPublishError({
      kind: 'ambiguous',
      outcome: 'rate_limited',
    } as const);
    expect(() => recordedRefusal(after, fromProvider)).toThrow(/does not show/);
    expect(() => witnessRecordedAttempt(fromProvider)).toThrow(
      /already witnessed as publish_error/,
    );
    const answered = witnessVerifyAnswer({ kind: 'transient' } as const);
    expect(() => refusedByProvider(after, answered)).toThrow(/does not show/);
    const refusal = witnessPublishError({ kind: 'absent' } as const);
    expect(() => verifiedAbsent(after, refusal)).toThrow(/does not show/);
    const unrecorded = { outcome: 'rate_limited' } as Witnessed<{
      readonly outcome: 'rate_limited';
    }>;
    expect(() => recordedRefusal(after, unrecorded)).toThrow(/not witnessed/);
  });
});

const TEN_YEARS_HOURS = 87_660;

function noDeadline(at: Temporal.Instant, attemptCount = 1): PlanFacts {
  return { ...facts(true), now: at, attemptCount, deadlineAt: null };
}

function rateLimited(resetAt: Temporal.Instant) {
  const error = witnessPublishError({ kind: 'rate_limited', scope: 'account', resetAt } as const);
  return { kind: 'failure', error } as const;
}

function timing(planned: Plan): { runAt: string | undefined; retryAfter: string | undefined } {
  return { runAt: planned.runAt?.toString(), retryAfter: planned.retryAfter?.toString() };
}

describe('reset cap', () => {
  const day = NOW.add({ hours: 24 }).toString();

  it('waits at most 24 h for a reset after the public mark when no deadline applies', () => {
    const planned = plan(rateLimited(NOW.add({ hours: TEN_YEARS_HOURS })), noDeadline(NOW));
    expect(planned).toMatchObject({ state: 'retry_wait', reason: 'rate_limited' });
    expect(timing(planned)).toEqual({ runAt: day, retryAfter: day });
  });

  it('caps a recorded reset the same way', () => {
    const planned = recordedPlan(
      {
        outcome: 'rate_limited',
        error_code: 'rate_limited',
        error_message: null,
        retry_after: new Date(NOW.add({ hours: TEN_YEARS_HOURS }).epochMilliseconds),
        remote_id: null,
        remote_url: null,
        anchor: null,
      },
      noDeadline(NOW),
    );
    expect(planned).toMatchObject({ state: 'retry_wait', reason: 'rate_limited' });
    expect(planned && timing(planned)).toEqual({ runAt: day, retryAfter: day });
  });

  it('still fails a main item whose reset is past its deadline', () => {
    const main = { ...facts(true), deadlineAt: NOW.add({ hours: 6 }) };
    for (const hours of [30, TEN_YEARS_HOURS]) {
      expect(plan(rateLimited(NOW.add({ hours })), main)).toMatchObject({
        state: 'failed',
        reason: 'rate_limit_beyond_deadline',
      });
    }
    const soon = plan(rateLimited(NOW.add({ hours: 2 })), main);
    expect(soon.state).toBe('retry_wait');
    expect(timing(soon).runAt).toBe(NOW.add({ hours: 2 }).toString());
  });

  it('keeps a reset under 24 h as it is for a later item', () => {
    const planned = plan(rateLimited(NOW.add({ hours: 2 })), noDeadline(NOW));
    expect(timing(planned).runAt).toBe(NOW.add({ hours: 2 }).toString());
  });

  it('fails a thread item as incomplete after five waits of at most 24 h', () => {
    const later = laterItem({
      position: 1,
      role: 'thread',
      state: 'sending',
      remote_id: null,
      anchor: null,
      rendered_text: 'reply',
      delay_minutes: null,
    });
    let at = NOW;
    for (let claim = 1; claim <= 5; claim++) {
      const planned = plan(rateLimited(at.add({ hours: TEN_YEARS_HOURS })), noDeadline(at, claim));
      expect(planned.state).toBe('retry_wait');
      at = planned.runAt ?? at;
    }
    expect(at.toString()).toBe(NOW.add({ hours: 5 * 24 }).toString());
    const last = plan(rateLimited(at.add({ hours: TEN_YEARS_HOURS })), noDeadline(at, 6));
    expect(last).toMatchObject({ state: 'failed', reason: 'attempts_exhausted' });
    expect(failedReason(last.reason, later)).toBe('thread_incomplete');
  });
});

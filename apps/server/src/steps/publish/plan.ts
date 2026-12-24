import type { DestinationState, ItemAnchor, ProviderError, StateReason } from '@kronaut/core';
import { Temporal } from 'temporal-polyfill';
import { backoffMs, cappedReset, type RandomInt } from './backoff.ts';
import { assertWitnessed, type Source, type Witnessed } from './evidence.ts';
import type { RefreshOutcome } from './refresh/refresh.ts';
import type { Probed } from './verify/verify-run.ts';

export const MAX_ATTEMPTS = 6;
const ERROR_MESSAGE_MAX = 2000;

export type AttemptOutcome =
  | 'ok'
  | 'retry_not_sent'
  | 'rate_limited'
  | 'unconfirmed'
  | 'interrupted'
  | 'permanent'
  | 'auth_expired'
  | 'auth_revoked'
  | 'app_config'
  | 'canceled'
  | 'duplicate'
  | 'verify_found'
  | 'verify_absent'
  | 'verify_inconclusive';

export type RunResult =
  | {
      readonly kind: 'published';
      readonly remoteId: string;
      readonly url?: string;
      readonly anchor?: ItemAnchor;
    }
  | { readonly kind: 'pending'; readonly pollAfterMs: number }
  | {
      readonly kind: 'failure';
      readonly error: Witnessed<ProviderError>;
      readonly refresh?: RefreshOutcome;
    }
  | { readonly kind: 'canceled' };

export type AccountIncident = 'auth_revoked' | 'auth_expired' | 'refresh_token_lost';

export type SideEffect =
  | { readonly kind: 'account'; readonly incident: AccountIncident }
  | { readonly kind: 'app'; readonly code: string };

export interface Plan {
  readonly state: DestinationState;
  readonly reason: StateReason | null;
  readonly outcome: AttemptOutcome;
  readonly runAt?: Temporal.Instant;
  readonly deadlineAt?: Temporal.Instant;
  readonly remoteId?: string;
  readonly remoteUrl?: string;
  readonly anchor?: ItemAnchor;
  readonly retryAfter?: Temporal.Instant;
  readonly errorCode?: string;
  readonly errorMessage?: string;
  readonly lastError?: { readonly code: string; readonly message: string | null };
  readonly sideEffect?: SideEffect;
  readonly resolution?: 'verified';
}

interface AttemptFacts {
  readonly attemptCount: number;
  readonly deadlineAt: Temporal.Instant | null;
  readonly now: Temporal.Instant;
  readonly random: RandomInt;
  readonly asyncElapsedMs: number | null;
  readonly asyncGiveUpAfterMs: number | null;
}

export type PlanFacts = AttemptFacts &
  ({ readonly afterPublic: false } | { readonly afterPublic: true });

type BeforePublic = Extract<PlanFacts, { readonly afterPublic: false }>;

const NOT_SENT = Symbol('notSent');

interface NotSent {
  readonly [NOT_SENT]: 'provider_refused' | 'verified_absent';
}

type ResendFacts = AttemptFacts &
  ({ readonly afterPublic: false } | { readonly afterPublic: true; readonly notSent: NotSent });

type Refusal = Extract<ProviderError, { readonly kind: 'transient' | 'rate_limited' }>;

function provenNotSent(
  facts: PlanFacts,
  evidence: object,
  from: readonly Source[],
  holds: boolean,
): ResendFacts {
  if (!facts.afterPublic) return facts;
  assertWitnessed(evidence, from, holds);
  return { ...facts, notSent: { [NOT_SENT]: 'provider_refused' } };
}

export function refusedByProvider(facts: PlanFacts, error: Witnessed<Refusal>): ResendFacts {
  return provenNotSent(
    facts,
    error,
    ['publish_error', 'recorded_attempt'],
    error.kind === 'transient' || error.kind === 'rate_limited',
  );
}

export function recordedRefusal(
  facts: PlanFacts,
  attempt: Witnessed<{ readonly outcome: 'rate_limited' }>,
): ResendFacts {
  return provenNotSent(facts, attempt, ['recorded_attempt'], attempt.outcome === 'rate_limited');
}

export function verifiedAbsent(
  facts: AttemptFacts,
  probed: Extract<Probed, { readonly kind: 'absent' }>,
): ResendFacts {
  assertWitnessed(probed, ['verify_answer'], probed.kind === 'absent');
  return { ...facts, afterPublic: true, notSent: { [NOT_SENT]: 'verified_absent' } };
}

export interface RetryTiming {
  readonly retryAfter?: Temporal.Instant | undefined;
  readonly immediate?: boolean;
}

function message(detail: string | undefined): string | undefined {
  return detail === undefined ? undefined : detail.slice(0, ERROR_MESSAGE_MAX);
}

export function errorFields(error: ProviderError): { errorCode: string; errorMessage?: string } {
  const code = error.kind === 'permanent' || error.kind === 'app_config' ? error.code : error.kind;
  const detail = 'detail' in error ? message(error.detail) : undefined;
  return detail === undefined ? { errorCode: code } : { errorCode: code, errorMessage: detail };
}

export function retry(
  reason: StateReason,
  outcome: AttemptOutcome,
  facts: ResendFacts,
  timing: RetryTiming = {},
): Plan {
  const { immediate = false } = timing;
  const retryAfter = cappedReset(facts.now, timing.retryAfter);
  const after = retryAfter === undefined ? {} : { retryAfter };
  if (facts.attemptCount >= MAX_ATTEMPTS) {
    return { state: 'failed', reason: 'attempts_exhausted', outcome, ...after };
  }
  const { deadlineAt } = facts;
  if (
    retryAfter !== undefined &&
    deadlineAt !== null &&
    Temporal.Instant.compare(retryAfter, deadlineAt) > 0
  ) {
    return { state: 'failed', reason: 'rate_limit_beyond_deadline', outcome, ...after };
  }
  let runAt = immediate
    ? facts.now
    : facts.now.add({ milliseconds: backoffMs(facts.attemptCount, facts.random) });
  if (retryAfter !== undefined && Temporal.Instant.compare(retryAfter, runAt) > 0) {
    runAt = retryAfter;
  }
  if (deadlineAt !== null && Temporal.Instant.compare(runAt, deadlineAt) > 0) {
    return { state: 'failed', reason: 'late_window_exceeded', outcome, ...after };
  }
  return { state: 'retry_wait', reason, outcome, runAt, ...after };
}

export function firstCheckAt(
  now: Temporal.Instant,
  random: RandomInt,
  pollAfterMs?: number,
): Temporal.Instant {
  return now.add({ milliseconds: pollAfterMs ?? backoffMs(0, random) });
}

function verifying(
  reason: StateReason,
  outcome: AttemptOutcome,
  facts: PlanFacts,
  pollAfterMs?: number,
): Plan {
  return {
    state: 'verifying',
    reason,
    outcome,
    runAt: firstCheckAt(facts.now, facts.random, pollAfterMs),
  };
}

function unsure(facts: PlanFacts): Plan {
  return facts.afterPublic
    ? verifying('ambiguous_response', 'unconfirmed', facts)
    : retry('interrupted_safe', 'retry_not_sent', facts);
}

export function unconfirmedIfBlocked(planned: Plan): Plan {
  if (planned.state !== 'blocked') return planned;
  return {
    state: 'unconfirmed',
    reason: 'ambiguous_response',
    outcome: planned.outcome,
    ...(planned.sideEffect === undefined ? {} : { sideEffect: planned.sideEffect }),
  };
}

function blocked(planned: Plan, facts: PlanFacts): Plan {
  return facts.afterPublic ? unconfirmedIfBlocked(planned) : planned;
}

function appConfigPlan(outcome: AttemptOutcome, code: string): Plan {
  return {
    state: 'blocked',
    reason: 'app_credentials_invalid',
    outcome,
    sideEffect: { kind: 'app', code },
  };
}

function refreshPlan(refresh: RefreshOutcome, facts: BeforePublic): Plan {
  switch (refresh.kind) {
    case 'refreshed':
      return retry('auth_refreshed', 'auth_expired', facts, { immediate: true });
    case 'rejected':
      return {
        state: 'blocked',
        reason: refresh.lost ? 'refresh_token_lost' : 'account_needs_reauth',
        outcome: 'auth_expired',
        sideEffect: {
          kind: 'account',
          incident: refresh.lost ? 'refresh_token_lost' : 'auth_revoked',
        },
      };
    case 'app':
      return appConfigPlan('auth_expired', refresh.code);
    case 'skipped':
    case 'transient':
      return retry('transient_error', 'auth_expired', facts);
  }
}

function failurePlan(error: Witnessed<ProviderError>, facts: PlanFacts): Plan {
  switch (error.kind) {
    case 'transient':
      return retry('transient_error', 'retry_not_sent', refusedByProvider(facts, error));
    case 'rate_limited':
      return retry('rate_limited', 'rate_limited', refusedByProvider(facts, error), {
        retryAfter: error.resetAt,
      });
    case 'ambiguous':
      return unsure(facts);
    case 'duplicate':
      return error.remoteId === undefined
        ? verifying('ambiguous_response', 'duplicate', facts)
        : { state: 'published', reason: null, outcome: 'duplicate', remoteId: error.remoteId };
    case 'permanent':
      return {
        state: 'failed',
        reason: 'permanent_error',
        outcome: 'permanent',
        lastError: { code: error.code, message: message(error.detail) ?? null },
      };
    case 'auth_expired':
    case 'auth_revoked':
      return blocked(
        {
          state: 'blocked',
          reason: 'account_needs_reauth',
          outcome: error.kind,
          sideEffect: { kind: 'account', incident: error.kind },
        },
        facts,
      );
    case 'app_config':
      return blocked(appConfigPlan('app_config', error.code), facts);
  }
}

export function plan(result: RunResult, facts: PlanFacts): Plan {
  switch (result.kind) {
    case 'published':
      return {
        state: 'published',
        reason: null,
        outcome: 'ok',
        remoteId: result.remoteId,
        ...(result.url === undefined ? {} : { remoteUrl: result.url }),
        ...(result.anchor === undefined ? {} : { anchor: result.anchor }),
      };
    case 'canceled':
      return facts.afterPublic
        ? verifying('ambiguous_response', 'unconfirmed', facts)
        : { state: 'canceled', reason: 'user_canceled', outcome: 'canceled' };
    case 'pending':
      if (facts.afterPublic) {
        return verifying('provider_processing', 'unconfirmed', facts, result.pollAfterMs);
      }
      if (
        facts.asyncGiveUpAfterMs !== null &&
        facts.asyncElapsedMs !== null &&
        facts.asyncElapsedMs > facts.asyncGiveUpAfterMs
      ) {
        return { state: 'failed', reason: 'async_give_up', outcome: 'retry_not_sent' };
      }
      return {
        state: 'retry_wait',
        reason: 'provider_processing',
        outcome: 'retry_not_sent',
        runAt: facts.now.add({ milliseconds: result.pollAfterMs }),
      };
    case 'failure': {
      const planned =
        result.refresh !== undefined && !facts.afterPublic
          ? refreshPlan(result.refresh, facts)
          : failurePlan(result.error, facts);
      return { ...planned, ...errorFields(result.error) };
    }
  }
}

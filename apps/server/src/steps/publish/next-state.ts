import type { StateReason } from '@kronaut/core';
import { Temporal } from 'temporal-polyfill';
import type { BrokerAnswer } from '../../base/broker/actions.ts';
import { errorOf, type ProviderFault } from '../../base/broker/provider-fault.ts';
import type { SendRow } from '../../records/sends/read.ts';
import { isUnproven, type Refusal, refusalOf } from '../../records/sends/refusal.ts';
import { type SendTarget, standingOf } from '../../records/sends/standing.ts';
import { anchorOf } from './chain.ts';
import { witnessBrokerAnswer, witnessSendRecord } from './evidence.ts';
import {
  type AttemptFacts,
  type AttemptOutcome,
  errorFields,
  type Plan,
  type PlanFacts,
  plan,
  retry,
  retryUncounted,
  verifying,
} from './plan.ts';

export type RunAnswer = BrokerAnswer<'publish.run'>;
type RefusedReason = Extract<RunAnswer, { kind: 'refused' }>['reason'];

// `lost` also stands for the reaper, which has no answer at all. The app looks at a file itself, so `no_file` never
// gets here.
export type Answered =
  | Exclude<RunAnswer, { kind: 'no_file' }>
  | NoAnswer
  | { readonly kind: 'file'; readonly state: 'damaged' | 'away' };

export interface NoAnswer {
  readonly kind: 'not_started' | 'lost';
}

export const LOST: NoAnswer = { kind: 'lost' };

export interface SendView {
  readonly part: SendRow | undefined;
  readonly target: SendTarget;
  readonly attemptId: string;
  readonly answer: Answered;
}

export interface NextFacts extends AttemptFacts {
  readonly counted: boolean;
  // Why the channel can't publish now, or null when it can.
  readonly channelBlock: StateReason | null;
  readonly cancelRequested: boolean;
}

const SNAPSHOT_INVALID = 'snapshot_invalid';
export const MEDIA_DAMAGED = 'media_damaged';

const OUTCOME_OF: Readonly<Record<Refusal['kind'], AttemptOutcome>> = {
  absent: 'verify_absent',
  permanent: 'permanent',
  rate_limited: 'rate_limited',
  transient: 'retry_not_sent',
  ambiguous: 'unconfirmed',
  duplicate: 'duplicate',
  app_config: 'app_config',
  auth_expired: 'auth_expired',
  auth_revoked: 'auth_revoked',
};

// Whether this attempt, or a send before it, can have reached the public, whatever its answer said.
export function mayHaveSent({ part, target, attemptId }: SendView): boolean {
  if (part === undefined) return false;
  const mayBeLive = standingOf(part, target) !== 'free';
  return mayBeLive || part.attempt_id === attemptId;
}

function invalid(code: string, facts: AttemptFacts): Plan {
  const error = witnessBrokerAnswer({ kind: 'permanent', code } as const);
  return plan({ kind: 'failure', error }, { ...facts, afterPublic: false });
}

function interrupted(facts: AttemptFacts): Plan {
  return retry('interrupted_safe', 'interrupted', { ...facts, afterPublic: false });
}

function blocked(reason: StateReason, outcome: AttemptOutcome): Plan {
  return { state: 'blocked', reason, outcome };
}

function notRun(reason: RefusedReason, facts: NextFacts): Plan {
  switch (reason) {
    case 'canceled':
      return plan({ kind: 'canceled' }, { ...facts, afterPublic: false });
    case 'app':
      return blocked('app_credentials_invalid', 'app_config');
    case 'no_credential':
      return blocked('account_needs_reauth', 'auth_revoked');
    case 'channel':
      return facts.channelBlock === null
        ? retryUncounted(facts)
        : blocked(facts.channelBlock, 'auth_revoked');
    case 'paused':
    case 'running':
    case 'stopping':
      return retryUncounted(facts);
    case 'fenced':
    case 'lease_lost':
      return interrupted(facts);
  }
}

// Other bytes stay other bytes. A file that is away may only wait for its disk, so it is tried again first. Nothing was
// sent either way, so a consent to the same content still counts once the file is back (ADR-0087).
function unusableFile(state: 'damaged' | 'away', facts: AttemptFacts): Plan {
  const planned = retry('transient_error', 'retry_not_sent', { ...facts, afterPublic: false });
  const errorCode = MEDIA_DAMAGED;
  if (state === 'away' && planned.state !== 'failed') return { ...planned, errorCode };
  return {
    state: 'failed',
    reason: 'media_damaged',
    outcome: planned.outcome,
    errorCode,
    lastError: { code: errorCode, message: null },
  };
}

// Nothing of this attempt went out, so its answer decides.
function byAnswer(answer: Answered, facts: NextFacts): Plan {
  const before = { ...facts, afterPublic: false } as const;
  switch (answer.kind) {
    case 'pending':
      return plan(answer, before);
    case 'invalid':
      return invalid(answer.code, facts);
    case 'file':
      return unusableFile(answer.state, facts);
    case 'failed': {
      const error = witnessBrokerAnswer(errorOf(answer.error));
      const { refresh } = answer;
      return plan(
        { kind: 'failure', error, ...(refresh === undefined ? {} : { refresh }) },
        before,
      );
    }
    case 'refused':
      return notRun(answer.reason, facts);
    case 'not_started':
      return retryUncounted(facts);
    case 'settled':
    case 'lost':
      return interrupted(facts);
  }
}

function refusalFields(refusal: Refusal): Pick<Plan, 'errorCode' | 'errorMessage' | 'lastError'> {
  if (refusal.kind === 'absent') return {};
  const fields = errorFields(errorOf(refusal));
  const lastError = { code: fields.errorCode, message: fields.errorMessage ?? null };
  return { ...fields, lastError };
}

function mayBeLive(part: SendRow, answer: Answered, facts: PlanFacts): Plan {
  const refusal = refusalOf(part.refusal);
  if (refusal !== null) {
    return {
      state: 'unconfirmed',
      reason: 'ambiguous_response',
      outcome: OUTCOME_OF[refusal.kind],
      ...refusalFields(refusal),
    };
  }
  if (answer.kind === 'pending') return plan(answer, facts);
  if (answer.kind === 'settled' && answer.error !== undefined) {
    const { error } = answer;
    const planned = verifying('ambiguous_response', OUTCOME_OF[error.kind], facts);
    return { ...planned, ...errorFields(errorOf(error)) };
  }
  const reason = answer.kind === 'lost' ? 'interrupted_after_send' : 'ambiguous_response';
  return verifying(reason, 'unconfirmed', facts);
}

function published(part: SendRow, facts: PlanFacts): Plan {
  if (part.remote_id === null) throw new Error('a confirmed part has no id');
  const anchor = part.anchor === null ? undefined : anchorOf(part.anchor);
  return plan(
    {
      kind: 'published',
      liveAt:
        part.settled_at === null
          ? facts.now
          : Temporal.Instant.fromEpochMilliseconds(part.settled_at.getTime()),
      remoteId: part.remote_id,
      ...(part.remote_url === null ? {} : { url: part.remote_url }),
      ...(anchor === undefined ? {} : { anchor }),
    },
    facts,
  );
}

// A schedule with an earlier send in doubt ends with a check or a person, never as not sent.
function stillInDoubt(planned: Plan, facts: NextFacts & { readonly afterPublic: true }): Plan {
  const { state, outcome, errorCode, errorMessage, lastError } = planned;
  const stops = state === 'retry_wait' && facts.cancelRequested;
  if (!stops && state !== 'failed' && state !== 'canceled' && state !== 'blocked') return planned;
  return {
    ...(state === 'blocked'
      ? { state: 'unconfirmed', reason: 'ambiguous_response', outcome }
      : verifying('ambiguous_response', outcome, facts)),
    ...(errorCode === undefined ? {} : { errorCode }),
    ...(errorMessage === undefined ? {} : { errorMessage }),
    ...(lastError === undefined ? {} : { lastError }),
  };
}

// A re-send that is stopped before it starts leaves the send before it as unsettled as it was.
function stoppedResend(planned: Plan, facts: NextFacts): Plan {
  const stopped = planned.state === 'canceled' || facts.cancelRequested;
  if (!stopped) return planned;
  return { state: 'unconfirmed', reason: 'ambiguous_response', outcome: planned.outcome };
}

function refusedNow({ part, attemptId }: SendView): ProviderFault | null {
  if (part === undefined || (part.basis !== 'refused' && !isUnproven(part.refusal))) return null;
  if (part.attempt_id !== attemptId) return null;
  const refusal = refusalOf(part.refusal);
  return refusal === null || refusal.kind === 'absent' ? null : refusal;
}

// The one place that turns what the broker wrote and answered into the destination's next state (PRD-010). The worker,
// the reaper and the check all use it.
export function nextState(view: SendView, facts: NextFacts): Plan {
  const { part, target, answer } = view;
  const after = { ...facts, afterPublic: true } as const;
  const standing = standingOf(part, target);
  if (standing === 'invalid') return invalid(SNAPSHOT_INVALID, facts);
  if (part !== undefined && standing === 'held') {
    return part.state === 'confirmed' ? published(part, after) : mayBeLive(part, answer, after);
  }
  const refused = refusedNow(view);
  const planned =
    refused === null
      ? byAnswer(answer, facts)
      : plan({ kind: 'failure', error: witnessSendRecord(errorOf(refused)) }, after);
  if (standing === 'resend') return stoppedResend(planned, facts);
  return standing === 'retry' ? stillInDoubt(planned, after) : planned;
}

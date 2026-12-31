import type { StateReason } from '@kronaut/core';
import { Temporal } from 'temporal-polyfill';
import type { BrokerAnswer } from '../../../base/broker/actions.ts';
import type { PlanContext } from '../apply.ts';
import type { DestinationRef } from '../transition.ts';

export type CheckAnswer = BrokerAnswer<'publish.check'>;

// `lost` stands for a broker that didn't answer.
export type Checked = CheckAnswer | { readonly kind: 'lost' };

export interface VerifyRun {
  readonly ref: DestinationRef;
  readonly context: PlanContext;
  readonly claimedAttemptId: string;
  readonly position: number;
  readonly attemptCount: number;
  readonly deadlineAt: Temporal.Instant | null;
  readonly poll: boolean;
  readonly checks: number;
  readonly windowEnd: Temporal.Instant;
  // Why the part stays unconfirmed on a network that can't be asked. Null on one that can.
  readonly unverifiable: StateReason | null;
}

export type VerifyPrepared =
  { readonly kind: 'done' } | { readonly kind: 'run'; readonly run: VerifyRun };

export function instant(date: Date): Temporal.Instant {
  return Temporal.Instant.fromEpochMilliseconds(date.getTime());
}

const UNCONFIRMED_REASONS: ReadonlySet<string> = new Set([
  'ambiguous_response',
  'interrupted_after_send',
]);

export function unconfirmedReason(stateReason: string | null): StateReason {
  return stateReason !== null && UNCONFIRMED_REASONS.has(stateReason)
    ? (stateReason as StateReason)
    : 'ambiguous_response';
}

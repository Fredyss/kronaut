import { Temporal } from 'temporal-polyfill';
import type { SendRow } from '../../../records/sends/read.ts';
import type { SendTarget } from '../../../records/sends/standing.ts';
import { backoffMs, type RandomInt } from '../backoff.ts';
import { witnessSendRecord } from '../evidence.ts';
import { LOST, type NextFacts, nextState } from '../next-state.ts';
import { type AttemptOutcome, type Plan, retry, verifiedAbsent } from '../plan.ts';
import type { Checked, VerifyRun } from './verify-run.ts';

const STILL_RUNNING_MS = 60_000;

export type Settlement =
  | { readonly kind: 'apply'; readonly plan: Plan }
  | { readonly kind: 'recheck'; readonly next: Temporal.Instant };

export interface CheckedPart {
  readonly part: SendRow | undefined;
  readonly target: SendTarget;
  readonly attemptId: string;
}

export function factsOf(
  row: Pick<VerifyRun, 'attemptCount' | 'deadlineAt'>,
  now: Temporal.Instant,
  random: RandomInt,
): NextFacts {
  return {
    attemptCount: row.attemptCount,
    deadlineAt: row.deadlineAt,
    counted: true,
    now,
    random,
    asyncElapsedMs: null,
    asyncGiveUpAfterMs: null,
    channelBlock: null,
  };
}

// What the record says by itself. Null while it can only say that the part may be live.
export function recordedPlan(checked: CheckedPart, facts: NextFacts): Plan | null {
  const { part } = checked;
  if (part?.state === 'ready' && part.basis === 'absent') {
    const record = witnessSendRecord({ basis: part.basis } as const);
    return retry('absent_verified', 'verify_absent', verifiedAbsent(facts, record));
  }
  const planned = nextState({ ...checked, answer: LOST }, facts);
  if (planned.state === 'verifying') return null;
  const open = part?.state === 'open' && planned.state === 'failed';
  return open ? otherSend() : planned;
}

function otherSend(): Plan {
  return { state: 'unconfirmed', reason: 'verify_inconclusive', outcome: 'verify_inconclusive' };
}

export function attemptOutcome(part: SendRow | undefined): AttemptOutcome {
  if (part?.state === 'confirmed') return 'verify_found';
  if (part?.state === 'ready' && part.basis === 'absent') return 'verify_absent';
  // Absent as well, but the part was sent before that too.
  if (part?.state === 'open' && part.refusal !== null) return 'verify_absent';
  return 'verify_inconclusive';
}

function nextCheck(run: VerifyRun, checked: Checked, now: Temporal.Instant, random: RandomInt) {
  // The run that sent it still works on it, so the window can't close yet.
  if (checked.kind === 'later') return now.add({ milliseconds: STILL_RUNNING_MS });
  if (run.unverifiable !== null && checked.kind !== 'lost') return null;
  if (Temporal.Instant.compare(now, run.windowEnd) >= 0) return null;
  const delayMs = checked.kind === 'pending' ? checked.pollAfterMs : backoffMs(run.checks, random);
  const next = now.add({ milliseconds: delayMs });
  return Temporal.Instant.compare(next, run.windowEnd) > 0 ? run.windowEnd : next;
}

export function settlement(
  run: VerifyRun,
  checked: Checked,
  recorded: Plan | null,
  clock: { readonly now: Temporal.Instant; readonly random: RandomInt },
): Settlement {
  if (recorded !== null) {
    const verified = recorded.state === 'published' && !run.poll;
    return {
      kind: 'apply',
      plan: verified ? { ...recorded, resolution: 'verified' } : recorded,
    };
  }
  if (checked.kind === 'other_channel' || checked.kind === 'other_content') {
    return { kind: 'apply', plan: otherSend() };
  }
  const next = nextCheck(run, checked, clock.now, clock.random);
  if (next !== null) return { kind: 'recheck', next };
  const reason = run.unverifiable ?? 'verify_window_elapsed';
  return { kind: 'apply', plan: { state: 'unconfirmed', reason, outcome: 'verify_inconclusive' } };
}

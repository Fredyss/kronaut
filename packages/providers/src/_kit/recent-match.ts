import type { VerifyOutcome } from '@kronaut/core';
import { Temporal } from 'temporal-polyfill';

export interface AbsenceProof {
  readonly now: Temporal.Instant;
  readonly absentAfter: Temporal.Duration;
  readonly listingEnded: boolean;
  readonly newestFirst: boolean;
}

export interface RecentMatch<T> {
  readonly sentAt: Temporal.Instant;
  readonly clockSkew: Temporal.Duration;
  readonly createdAt: (item: T) => Temporal.Instant | undefined;
  readonly matches: (item: T) => boolean;
  readonly found: (item: T) => VerifyOutcome;
  readonly absence: AbsenceProof | 'never';
}

interface Scan<T> {
  readonly candidates: readonly T[];
  readonly untimedMatch: boolean;
  readonly reachedSince: boolean;
}

function scan<T>(items: readonly T[], rule: RecentMatch<T>): Scan<T> {
  const since = rule.sentAt
    .subtract(rule.clockSkew)
    .round({ smallestUnit: 'second', roundingMode: 'floor' });
  const candidates: T[] = [];
  let untimedMatch = false;
  let reachedSince = false;
  for (const item of items) {
    const at = rule.createdAt(item);
    if (at === undefined) untimedMatch ||= rule.matches(item);
    else if (Temporal.Instant.compare(at, since) < 0) reachedSince = true;
    else if (rule.matches(item)) candidates.push(item);
  }
  return { candidates, untimedMatch, reachedSince };
}

function provesAbsence(
  absence: AbsenceProof | 'never',
  sentAt: Temporal.Instant,
  reachedSince: boolean,
): boolean {
  if (absence === 'never') return false;
  const settled = Temporal.Instant.compare(absence.now, sentAt.add(absence.absentAfter)) >= 0;
  return settled && (absence.listingEnded || (absence.newestFirst && reachedSince));
}

export function decideRecentMatch<T>(items: readonly T[], rule: RecentMatch<T>): VerifyOutcome {
  const { candidates, untimedMatch, reachedSince } = scan(items, rule);
  if (untimedMatch) return { kind: 'inconclusive' };
  const [match, ...others] = candidates;
  if (match !== undefined)
    return others.length === 0 ? rule.found(match) : { kind: 'inconclusive' };
  return provesAbsence(rule.absence, rule.sentAt, reachedSince)
    ? { kind: 'absent' }
    : { kind: 'inconclusive' };
}

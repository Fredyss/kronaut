import type { Logger } from 'pino';
import type { Temporal } from 'temporal-polyfill';
import { HttpError } from '../errors.ts';
import { ipSubject } from './client-ip.ts';

export interface KeyCaller {
  readonly clientIp: string | null;
  readonly now: Temporal.Instant;
  readonly logger: Logger;
}

export interface RefusedKeyLimits {
  readonly perMinute: number;
  readonly maxAddresses: number;
}

export type KeyLookup = <T>(
  caller: KeyCaller,
  look: () => Promise<T | null>,
) => Promise<T | null | HttpError>;

interface Budget {
  left: number;
  at: number;
  warnedAt?: number;
}

const MS_PER_MINUTE = 60_000;
const WARN_EVERY_MS = 60_000;

function limited(left: number, perMs: number): HttpError {
  return new HttpError('rate_limited', 'Too many refused API keys. Try again later.', {
    retryAfterSeconds: Math.max(1, Math.ceil((1 - left) / perMs / 1000)),
  });
}

// Kept in memory, because a count in the database would cost as much as the lookup it saves (ADR-0119).
// The budget is taken before the lookup, so parallel requests can't outrun it, and given back unless the
// key was refused.
export function createKeyLookup({ perMinute, maxAddresses }: RefusedKeyLimits): KeyLookup {
  const perMs = perMinute / MS_PER_MINUTE;
  const budgets = new Map<string, Budget>();

  const refill = (subject: string, nowMs: number): Budget => {
    const known = budgets.get(subject);
    if (known === undefined) return { left: perMinute, at: nowMs };
    const gained = Math.max(0, nowMs - known.at) * perMs;
    return {
      ...known,
      left: Math.min(perMinute, known.left + gained),
      at: Math.max(known.at, nowMs),
    };
  };
  const store = (subject: string, budget: Budget): void => {
    budgets.delete(subject);
    if (budget.left >= perMinute) return;
    budgets.set(subject, budget);
    if (budgets.size <= maxAddresses) return;
    const [oldest] = budgets.keys();
    if (oldest !== undefined) budgets.delete(oldest);
  };
  const giveBack = (subject: string): void => {
    const known = budgets.get(subject);
    if (known !== undefined) store(subject, { ...known, left: known.left + 1 });
  };

  const warn = (subject: string, budget: Budget, logger: Logger): void => {
    if (budget.warnedAt !== undefined && budget.at - budget.warnedAt < WARN_EVERY_MS) return;
    store(subject, { ...budget, warnedAt: budget.at });
    logger.warn('an address sent too many refused API keys; its keys are not looked up for now');
  };

  return async (caller, look) => {
    if (caller.clientIp === null) return await look();
    const subject = ipSubject(caller.clientIp);
    const budget = refill(subject, caller.now.epochMilliseconds);
    if (budget.left < 1) {
      warn(subject, budget, caller.logger);
      return limited(budget.left, perMs);
    }
    store(subject, { ...budget, left: budget.left - 1 });
    let refused = false;
    try {
      const found = await look();
      refused = found === null;
      return found;
    } finally {
      if (!refused) giveBack(subject);
    }
  };
}

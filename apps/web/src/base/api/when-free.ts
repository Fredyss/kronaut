import { detailCodes, errorCode, errorStatus, retryAfterSeconds } from './errors.ts';
import { sleep } from './retry.ts';

const PATIENCE_MS = 20_000;
const DEFAULT_WAIT_MS = 5000;
const SHORTEST_WAIT_MS = 1000;

// How long a person still waits, shared by all uploads of one save.
export interface Patience {
  leftMs: number;
}

export function freshPatience(): Patience {
  return { leftMs: PATIENCE_MS };
}

// An image that took too long to draw would take as long again.
function isBusy(error: unknown): boolean {
  if (errorStatus(error) !== 503 || errorCode(error) !== 'unavailable') return false;
  return !detailCodes(error).includes('took_too_long');
}

// Kronaut had no turn free, so this request changed nothing. Other busy answers name no time to wait.
export function hadNoTurn(error: unknown): boolean {
  return isBusy(error) && retryAfterSeconds(error) !== null;
}

function waitFor(error: unknown): number {
  const seconds = retryAfterSeconds(error);
  return seconds === null ? DEFAULT_WAIT_MS : Math.max(seconds * 1000, SHORTEST_WAIT_MS);
}

export async function whenFree<T>(
  patience: Patience,
  send: () => Promise<T>,
  signal = new AbortController().signal,
): Promise<T> {
  for (;;) {
    try {
      return await send();
    } catch (error) {
      const wait = waitFor(error);
      if (!isBusy(error) || wait > patience.leftMs) throw error;
      patience.leftMs -= wait;
      await sleep(wait, signal);
    }
  }
}

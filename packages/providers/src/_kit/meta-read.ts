import { type ProviderError, ProviderFailure } from '@kronaut/core';
import { toProviderFailure } from './failure.ts';

const UNEXPLAINED = new Set(['graph_error', 'policy_blocked', 'unexpected_response']);
// Missing permissions, and a post or metric that doesn't exist.
const REFUSALS = new Set([3, 10, 100, 283]);

function refusesForGood(detail: string | undefined): boolean {
  const code = Number(detail?.split('/')[0]);
  return REFUSALS.has(code) || (code >= 200 && code <= 299);
}

function readError(error: ProviderError): ProviderError {
  if (error.kind !== 'permanent' || !UNEXPLAINED.has(error.code)) return error;
  if (refusesForGood(error.detail)) return error;
  return { kind: 'transient', detail: error.detail ?? error.code };
}

// A final failure ends a post's reads or empties its insights, so on a read only a known refusal is one. Anything else is tried again, up to the cap per step.
export async function metaRead<T>(read: () => Promise<T>): Promise<T> {
  try {
    return await read();
  } catch (error) {
    throw new ProviderFailure(readError(toProviderFailure(error, 'none').error), { cause: error });
  }
}

import type { ProviderError, StepEffect } from '@kronaut/core';
import { unexpectedResponse } from './failure.ts';
import { guardPublicFailure, type PublicRefusal } from './public-refusal.ts';

const RETRYABLE_CLIENT_STATUS: ReadonlySet<number> = new Set([408, 425]);

export interface StatusPolicy {
  readonly rateLimited: () => ProviderError;
  readonly publicRefusals: readonly PublicRefusal[];
  readonly networkCode?: string | number | undefined;
  readonly known?: () => ProviderError | undefined;
  readonly unauthorized?: () => ProviderError;
  readonly clientError?: () => ProviderError;
  readonly serverDetail?: string;
  readonly otherStatus?: () => ProviderError;
}

function unknownClientError(status: number, effect: StepEffect): ProviderError {
  const detail = `http_${status}`;
  if (effect === 'public') return { kind: 'ambiguous', detail };
  if (RETRYABLE_CLIENT_STATUS.has(status)) return { kind: 'transient', detail };
  return { kind: 'permanent', code: 'unexpected_status', detail };
}

function classify(status: number, effect: StepEffect, policy: StatusPolicy): ProviderError {
  const known = policy.known?.();
  if (known !== undefined) return known;
  if (status === 429) return policy.rateLimited();
  if (status === 401) return policy.unauthorized?.() ?? { kind: 'auth_expired' };
  if (status >= 400 && status < 500)
    return policy.clientError?.() ?? unknownClientError(status, effect);
  if (status >= 500) {
    const detail = policy.serverDetail ?? `http_${status}`;
    return { kind: effect === 'public' ? 'ambiguous' : 'transient', detail };
  }
  return policy.otherStatus?.() ?? unexpectedResponse(effect).error;
}

export function failureForStatus(
  status: number,
  effect: StepEffect,
  policy: StatusPolicy,
): ProviderError {
  const error = classify(status, effect, policy);
  if (effect !== 'public') return error;
  return guardPublicFailure(error, { status, code: policy.networkCode }, policy.publicRefusals);
}

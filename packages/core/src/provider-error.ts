import type { Temporal } from 'temporal-polyfill';

export type RateLimitScope = 'account' | 'app' | 'instance';

// `unproven`: a refusal that doesn't prove by itself that nothing went out. The next try of the same send asks the network.
export type ProviderError =
  | { kind: 'transient'; detail?: string; unproven?: true }
  | { kind: 'ambiguous'; detail?: string }
  | { kind: 'permanent'; code: string; detail?: string }
  | { kind: 'duplicate'; remoteId?: string }
  | { kind: 'rate_limited'; scope: RateLimitScope; resetAt: Temporal.Instant; unproven?: true }
  | { kind: 'auth_expired' }
  | { kind: 'auth_revoked' }
  | { kind: 'app_config'; code: string; detail?: string };

type ProviderErrorKind = ProviderError['kind'];

export type ByKind<T> = {
  readonly [K in ProviderErrorKind]: (error: Extract<ProviderError, { kind: K }>) => T;
};

export function byKind<T>(error: ProviderError, table: ByKind<T>): T {
  const outcome = table[error.kind] as (error: ProviderError) => T;
  return outcome(error);
}

function describe(error: ProviderError): string {
  return error.kind === 'permanent' || error.kind === 'app_config'
    ? `${error.kind}:${error.code}`
    : error.kind;
}

export class ProviderFailure extends Error {
  readonly error: ProviderError;

  constructor(error: ProviderError, options?: { cause?: unknown }) {
    super(`provider error: ${describe(error)}`, options);
    this.name = 'ProviderFailure';
    this.error = error;
  }
}

export function isProviderFailure(e: unknown): e is ProviderFailure {
  return e instanceof ProviderFailure;
}

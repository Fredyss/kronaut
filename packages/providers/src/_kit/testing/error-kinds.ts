import type { BaseContext } from '@kronaut/core';
import { isProviderFailure, type ProviderError, ProviderFailure } from '@kronaut/core';
import { revokeRetries, toProviderFailure } from '../failure.ts';
import {
  egressError,
  type ScriptedExchange,
  scriptedHttp,
  TEST_NOW,
  testBaseContext,
} from '../testing.ts';

export type ErrorKind = ProviderError['kind'];

const SAMPLES: { readonly [K in ErrorKind]: Extract<ProviderError, { kind: K }> } = {
  transient: { kind: 'transient', detail: 'injected' },
  ambiguous: { kind: 'ambiguous', detail: 'injected' },
  permanent: { kind: 'permanent', code: 'injected' },
  duplicate: { kind: 'duplicate' },
  rate_limited: { kind: 'rate_limited', scope: 'account', resetAt: TEST_NOW.add({ hours: 1 }) },
  auth_expired: { kind: 'auth_expired' },
  auth_revoked: { kind: 'auth_revoked' },
  app_config: { kind: 'app_config', code: 'injected' },
};

// Real egress throws an EgressError, not a kind; this fault takes the path a timeout takes in production.
export type Fault = ErrorKind | 'egress_timeout';

export const FAULTS: readonly Fault[] = [
  ...(Object.keys(SAMPLES) as ErrorKind[]),
  'egress_timeout',
];

export type KindTable<T> = { readonly [K in Fault]: T };

function thrown(fault: Fault): Error {
  return fault === 'egress_timeout' ? egressError('timeout') : new ProviderFailure(SAMPLES[fault]);
}

export function failingAt(
  script: readonly ScriptedExchange[],
  at: number,
  fault: Fault,
): ScriptedExchange[] {
  const target = script[at];
  if (target === undefined) throw new Error(`the script has no request ${at}`);
  return [
    ...script.slice(0, at),
    {
      ...(target.method === undefined ? {} : { method: target.method }),
      url: target.url,
      error: thrown(fault),
      sticky: true,
    },
  ];
}

export type Injection = readonly [Fault, number, ScriptedExchange[]];

export function injections(script: readonly ScriptedExchange[]): readonly Injection[] {
  return script.flatMap((_, at) =>
    FAULTS.map((fault): Injection => [fault, at, failingAt(script, at, fault)]),
  );
}

export interface Settled {
  readonly result?: unknown;
  readonly error?: ProviderError | undefined;
}

export async function settle(step: Promise<unknown>): Promise<Settled> {
  try {
    return { result: await step };
  } catch (error) {
    if (isProviderFailure(error)) return { error: error.error };
    throw error;
  }
}

export type ProbeOutcome = 'found' | 'absent' | 'inconclusive' | 'published' | 'pending';

const PROBE_KINDS: ReadonlySet<string> = new Set([
  'found',
  'absent',
  'inconclusive',
  'published',
  'pending',
]);

// The worker's verify probe reads any failure of verify or poll as inconclusive.
export function probeOutcome({ result, error }: Settled): ProbeOutcome {
  if (error !== undefined) return 'inconclusive';
  const kind = (result as { readonly kind?: unknown } | undefined)?.kind;
  if (typeof kind !== 'string' || !PROBE_KINDS.has(kind))
    throw new Error(`not a probe result: ${String(kind)}`);
  return kind as ProbeOutcome;
}

export type RevokeOutcome = 'revoked' | 'retried' | 'refused';

export function revokeOutcome({ error }: Settled): RevokeOutcome {
  if (error === undefined) return 'revoked';
  return revokeRetries(error) ? 'retried' : 'refused';
}

export function passedThrough(): KindTable<RevokeOutcome> {
  return Object.fromEntries(
    FAULTS.map((fault) => {
      const error = toProviderFailure(thrown(fault), 'private').error;
      return [fault, revokeRetries(error) ? 'retried' : 'refused'];
    }),
  ) as KindTable<RevokeOutcome>;
}

export async function revokeThrough(
  script: readonly ScriptedExchange[],
  revoke: (ctx: BaseContext) => Promise<void>,
): Promise<RevokeOutcome> {
  const http = scriptedHttp(script);
  const settled = await settle(revoke(testBaseContext(http)));
  http.assertDone();
  return revokeOutcome(settled);
}

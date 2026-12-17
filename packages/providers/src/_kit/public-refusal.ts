import type { ProviderError } from '@kronaut/core';

type RefusalBasis =
  | { readonly kind: 'documented'; readonly fact: string }
  | { readonly kind: 'resend_rechecks'; readonly fact: string }
  | { readonly kind: 'unverified'; readonly question: string };

export interface PublicRefusal {
  readonly kind: 'transient' | 'rate_limited';
  readonly status?: number;
  readonly code?: string | number | null;
  readonly subcode?: number | null;
  readonly basis: RefusalBasis;
}

interface RefusalAnswer {
  readonly status: number;
  readonly code?: string | number | undefined;
  readonly subcode?: number | undefined;
}

type Field = string | number | null | undefined;

function fieldMatches(wanted: Field, actual: string | number | undefined): boolean {
  if (wanted === undefined) return true;
  if (wanted === null) return actual === undefined;
  return wanted === actual;
}

function matches(entry: PublicRefusal, kind: string, answer: RefusalAnswer): boolean {
  const named = [entry.status, entry.code, entry.subcode].some((field) => field !== undefined);
  return (
    named &&
    entry.kind === kind &&
    fieldMatches(entry.status, answer.status) &&
    fieldMatches(entry.code, answer.code) &&
    fieldMatches(entry.subcode, answer.subcode)
  );
}

function detailOf(error: ProviderError, { status, code, subcode }: RefusalAnswer): string {
  if (error.kind === 'transient' && error.detail !== undefined) return error.detail;
  const codes = [code, subcode].filter((part) => part !== undefined);
  return codes.length === 0 ? `http_${status}` : [status, ...codes].join('/');
}

export function guardPublicFailure(
  error: ProviderError,
  answer: RefusalAnswer,
  refusals: readonly PublicRefusal[],
): ProviderError {
  if (error.kind !== 'transient' && error.kind !== 'rate_limited') return error;
  if (refusals.some((entry) => matches(entry, error.kind, answer))) return error;
  return { kind: 'ambiguous', detail: detailOf(error, answer) };
}

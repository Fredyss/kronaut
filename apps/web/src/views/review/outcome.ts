import { useQuery, useQueryClient } from '@tanstack/react-query';
import { errorCode, errorStatus } from '../../base/api/errors.ts';
import { m } from '../../i18n/review.ts';
import { keptKey } from './drafts.ts';
import { reasonOf } from './reviewer-queries.ts';

export type Choice = 'approve' | 'reject' | 'request_changes';

type Problem = 'closed' | 'refused' | 'failed' | 'code_expired' | 'consent';

export interface Outcome {
  readonly requestId: string;
  readonly kind: Choice | Problem;
}

const TEXT: Readonly<Record<Outcome['kind'], () => string>> = {
  approve: () => m.review_decided_approve(),
  reject: () => m.review_decided_reject(),
  request_changes: () => m.review_decided_request_changes(),
  closed: () => m.review_decide_closed(),
  refused: () => m.review_decide_refused(),
  failed: () => m.review_decide_failed(),
  code_expired: () => m.review_decide_code_expired(),
  consent: () => m.review_decide_consent(),
};

const CHOICES: ReadonlySet<string> = new Set<Choice>(['approve', 'reject', 'request_changes']);

export function outcomeText(outcome: Outcome): string {
  return TEXT[outcome.kind]();
}

export function isProblem(outcome: Outcome): boolean {
  return !CHOICES.has(outcome.kind);
}

export function problemOf(error: unknown): Problem {
  const code = errorCode(error);
  if (code === 'conflict' || code === 'not_found') return 'closed';
  if (errorStatus(error) !== 403) return 'failed';
  const reason = reasonOf(error);
  if (reason === 'otp_required') return 'code_expired';
  if (reason === 'consent_required') return 'consent';
  return 'refused';
}

function outcomeKey(postId: string) {
  return ['review', 'outcome', keptKey('outcome', postId)] as const;
}

// A decision can close the request, so the refetched post no longer carries it; the cache, unlike component state, survives the remount a language switch causes.
export function useOutcome(postId: string) {
  const queryClient = useQueryClient();
  const key = outcomeKey(postId);
  const stored = useQuery<Outcome | null>({
    queryKey: key,
    queryFn: () => null,
    enabled: false,
    staleTime: Number.POSITIVE_INFINITY,
    gcTime: Number.POSITIVE_INFINITY,
  });
  const set = (outcome: Outcome | null) => queryClient.setQueryData<Outcome | null>(key, outcome);
  return [stored.data ?? null, set] as const;
}

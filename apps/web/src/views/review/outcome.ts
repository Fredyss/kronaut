import { useQuery, useQueryClient } from '@tanstack/react-query';
import { errorStatus } from '../../base/api/errors.ts';
import { m } from '../../i18n/review.ts';

export type Choice = 'approve' | 'reject' | 'request_changes';

type Problem = 'closed' | 'refused' | 'failed';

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
};

export function outcomeText(outcome: Outcome): string {
  return TEXT[outcome.kind]();
}

export function isProblem(outcome: Outcome): boolean {
  return outcome.kind === 'closed' || outcome.kind === 'refused' || outcome.kind === 'failed';
}

export function problemOf(error: unknown): Problem {
  const status = errorStatus(error);
  if (status === 409 || status === 404) return 'closed';
  if (status === 403) return 'refused';
  return 'failed';
}

function outcomeKey(postId: string) {
  return ['review', 'outcome', postId] as const;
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

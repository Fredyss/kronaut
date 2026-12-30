const REASONS = [
  'expired',
  'factor_unsure',
  'password_unsure',
  'changes_unsure',
  'password_set',
  'has_account',
] as const;

export type LoginReason = (typeof REASONS)[number];

interface LoginSearch {
  readonly next?: string;
  readonly reason?: LoginReason;
}

export function loginSearch(search: Record<string, unknown>): LoginSearch {
  const reason = REASONS.find((known) => known === search.reason);
  return {
    ...(typeof search.next === 'string' ? { next: search.next } : {}),
    ...(reason === undefined ? {} : { reason }),
  };
}

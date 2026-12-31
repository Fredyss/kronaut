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

export function nextSearch({ next }: Record<string, unknown>): Pick<LoginSearch, 'next'> {
  return typeof next === 'string' ? { next } : {};
}

export function loginSearch(search: Record<string, unknown>): LoginSearch {
  const reason = REASONS.find((known) => known === search.reason);
  return {
    ...nextSearch(search),
    ...(reason === undefined ? {} : { reason }),
  };
}

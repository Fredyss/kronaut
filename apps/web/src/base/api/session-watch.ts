import { hashKey, type Mutation, type QueryClient } from '@tanstack/react-query';
import { ME_KEY } from './me.ts';
import { sessionWorks, settlesAt } from './session-change.ts';

// Hears every answer of `/v1/me`, and has it asked again when the last one came too early to settle a lost change.
export function watchSession(queryClient: QueryClient, askAgain: () => void): void {
  const me = hashKey(ME_KEY);
  let askedAt = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  queryClient.getQueryCache().subscribe((event) => {
    if (event.type !== 'updated' || event.query.queryHash !== me) return;
    if (event.action.type === 'fetch') askedAt = Date.now();
    if (event.action.type !== 'success' || event.action.manual === true) return;
    sessionWorks(askedAt);
    clearTimeout(timer);
    const due = settlesAt();
    if (due === undefined) return;
    timer = setTimeout(() => settlesAt() !== undefined && askAgain(), due - Date.now());
  });
}

// Signing out and signing in empty the cache, so a request that isn't in it says nothing about this session.
export function isOfThisSession(
  queryClient: QueryClient,
  mutation: Mutation<unknown, unknown, unknown, unknown>,
): boolean {
  const known: readonly unknown[] = queryClient.getMutationCache().getAll();
  return known.includes(mutation);
}

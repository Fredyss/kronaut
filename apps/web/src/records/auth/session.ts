import { ApiRequestError, type Client } from '@kronaut/sdk';
import { MutationCache, QueryCache, QueryClient, type QueryMeta } from '@tanstack/react-query';
import { isUnauthenticated } from '../../base/api/errors.ts';
import { ME_KEY, meQuery } from '../../base/api/me.ts';
import { holdRequests, resendCrossedRequests } from '../../base/api/resend.ts';
import { forgetChanges, recallChanges, sessionEnded } from '../../base/api/session-change.ts';
import { watchSession } from '../../base/api/session-watch.ts';
import { runOnceFree } from '../../base/ui/use-stay.ts';
import type { LoginReason } from './login-search.ts';

interface Page {
  toSignIn(reason: LoginReason): void;
  loadAnew(href?: string): void;
}

interface Session {
  readonly queryClient: QueryClient;
  // Nothing of the page outlives it: no form, no request and no answer that is still on its way.
  end(href?: string): void;
}

export function lostReason(): LoginReason | undefined {
  const [first, second] = sessionEnded();
  if (first === undefined) return undefined;
  return `${second === undefined ? first : 'changes'}_unsure`;
}

function retry(failures: number, error: unknown): boolean {
  if (error instanceof ApiRequestError && error.status > 0 && error.status < 500) return false;
  return failures < 2;
}

export function createSession(client: Client, page: Page): Session {
  recallChanges();
  let isOver = false;
  const queryClient: QueryClient = new QueryClient({
    queryCache: new QueryCache({ onError: (error, query) => expired(error, query.meta) }),
    mutationCache: new MutationCache({
      onError: (error, _variables, _context, mutation) => expired(error, mutation.meta),
    }),
    defaultOptions: { queries: { retry } },
  });
  // An answer that was on its way can have brought a new cookie, so the session may work after all.
  const checkSession = () => {
    queryClient.fetchQuery({ ...meQuery(client), staleTime: 0 }).catch(() => undefined);
  };
  watchSession(queryClient, {
    askAgain: checkSession,
    loadAnew: () => {
      if (!runOnceFree(checkSession)) end();
    },
  });
  function end(href?: string): void {
    isOver = true;
    forgetChanges();
    page.loadAnew(href);
  }
  function expired(error: unknown, meta: QueryMeta | undefined): void {
    if (isOver || !isUnauthenticated(error) || meta?.authAttempt === true) return;
    if (queryClient.getQueryData(ME_KEY) === undefined) return;
    if (runOnceFree(checkSession)) return;
    // Such a request isn't sent again when it crossed a new cookie, so its 401 alone doesn't end the session.
    if (meta?.isProof === true) {
      checkSession();
      return;
    }
    const reason = lostReason() ?? 'expired';
    queryClient.clear();
    page.toSignIn(reason);
  }
  // First, so that it also holds a request that is sent once more.
  holdRequests(client, () => isOver);
  resendCrossedRequests(client, () => queryClient.getQueryData(meQuery(client).queryKey)?.user.id);
  return { queryClient, end };
}

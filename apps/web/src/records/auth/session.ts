import { ApiRequestError, type Client } from '@kronaut/sdk';
import { MutationCache, QueryCache, QueryClient, type QueryMeta } from '@tanstack/react-query';
import { isUnauthenticated } from '../../base/api/errors.ts';
import { askAccountAgain, ME_KEY, meQuery } from '../../base/api/me.ts';
import { holdRequests, resendCrossedRequests } from '../../base/api/resend.ts';
import { forgetChanges, recallChanges, sessionEnded } from '../../base/api/session-change.ts';
import { signedOut, watchSession } from '../../base/api/session-watch.ts';
import { runOnceFree } from '../../base/ui/use-stay.ts';
import type { LoginReason } from './login-search.ts';

interface Page {
  toSignIn(reason: LoginReason): void;
  // The state of the address can name what the person before was doing.
  loadAnew(to: { readonly href?: string; readonly keepsState: boolean }): void;
}

interface Session {
  readonly queryClient: QueryClient;
  // Before each page that opens. A page with unsaved work can stay after the session has ended.
  forgetEnded(): void;
  signOut(): void;
}

// The page lives on for a moment, and what it sends then would go out as somebody else.
const NEVER = new Promise<never>(() => undefined);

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
  let keepsState = false;
  let endedAt: number | undefined;
  const queryClient: QueryClient = new QueryClient({
    queryCache: new QueryCache({ onError: (error, query) => expired(error, query.meta) }),
    mutationCache: new MutationCache({
      onError: (error, _variables, _context, mutation) => expired(error, mutation.meta),
    }),
    defaultOptions: { queries: { retry } },
  });
  // An answer that was on its way can have brought a new cookie, so the session may work after all.
  // An older question can still bring the person before, so its answer doesn't count.
  const checkSession = () => {
    if (queryClient.getQueryData(ME_KEY) !== undefined) return askAccountAgain(queryClient);
    queryClient.fetchQuery({ ...meQuery(client), staleTime: 0 }).catch(() => undefined);
  };
  const watch = watchSession(queryClient, {
    askAgain: checkSession,
    loadAnew: (isOwn) => {
      keepsState = isOwn;
      if (!runOnceFree(leave)) leave();
    },
  });
  function leave(): void {
    if (!isOver) end({ keepsState });
  }
  // Nothing of the page outlives it: no form, no request and no answer that is still on its way.
  function end(to: Parameters<Page['loadAnew']>[0]): void {
    isOver = true;
    forgetChanges();
    page.loadAnew(to);
  }
  const knownAt = () => {
    const account = queryClient.getQueryState(ME_KEY);
    return account?.data === undefined ? undefined : account.dataUpdatedAt;
  };
  function expired(error: unknown, meta: QueryMeta | undefined): void {
    if (isOver || !isUnauthenticated(error) || meta?.authAttempt === true) return;
    const known = knownAt();
    if (known === undefined || known === endedAt) return;
    if (runOnceFree(checkSession)) return;
    // Such a request isn't sent again when it crossed a new cookie, so its 401 alone doesn't end the session.
    if (meta?.isProof === true) {
      checkSession();
      return;
    }
    endedAt = known;
    page.toSignIn(lostReason() ?? 'expired');
  }
  const untilSure = async () => {
    try {
      await watch.untilSure();
    } finally {
      if (isOver) await NEVER;
    }
  };
  // First, so that it also holds a request that is sent once more.
  holdRequests(
    client,
    (kind) => {
      if (isOver) return NEVER;
      if (kind === 'session') return undefined;
      if (kind === 'question') return watch.asks();
      return untilSure();
    },
    () => (isOver ? NEVER : undefined),
  );
  resendCrossedRequests(client, () => queryClient.getQueryData(meQuery(client).queryKey)?.user.id);
  return {
    queryClient,
    forgetEnded: () => {
      if (endedAt !== undefined && knownAt() === endedAt) queryClient.clear();
    },
    signOut: () => {
      signedOut();
      end({ href: '/login', keepsState: false });
    },
  };
}

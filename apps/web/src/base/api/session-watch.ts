import { hashKey, type QueryClient } from '@tanstack/react-query';
import { ME_KEY, type Me } from './me.ts';
import { sessionWorks, settlesAt } from './session-change.ts';

// Another value after every sign-in in this browser, and none after signing out. All tabs share the cookie, so a page
// that knows an older value can belong to somebody else by now.
export const SIGNED_IN_KEY = 'kronaut:signed-in';

const signedInHere = new WeakSet<QueryClient>();

function lastSignIn(): string | null {
  try {
    return localStorage.getItem(SIGNED_IN_KEY);
  } catch {
    return null;
  }
}

// Every sign-in on this page goes through here. What the page before asked for is gone, also `/v1/me`.
export function startSession(queryClient: QueryClient): void {
  queryClient.clear();
  signedInHere.add(queryClient);
  try {
    localStorage.setItem(SIGNED_IN_KEY, crypto.randomUUID());
  } catch {}
}

export function signedOut(): void {
  try {
    localStorage.removeItem(SIGNED_IN_KEY);
  } catch {}
}

interface Watched {
  askAgain(): void;
  // The page belongs to a session before this one. `isOwn`: the next one began on this page.
  loadAnew(isOwn: boolean): void;
}

export interface Watch {
  // `/v1/me` goes out, and its answer is about whoever is signed in now.
  asks(): undefined;
  // Nothing while the page is sure whose it is. Otherwise it has to wait, and fails with the question.
  untilSure(): Promise<void> | undefined;
}

// The requests that wait for the answer to one question.
function createQueue() {
  const waiting = new Set<PromiseWithResolvers<void>>();
  const settle = (how: (one: PromiseWithResolvers<void>) => void) => {
    const all = [...waiting];
    waiting.clear();
    all.forEach(how);
  };
  return {
    wait: () => {
      const one = Promise.withResolvers<void>();
      waiting.add(one);
      return one.promise;
    },
    go: () => settle(({ resolve }) => resolve()),
    fail: (error: unknown) => settle(({ reject }) => reject(error)),
  };
}

// Hears every answer of `/v1/me`. A page serves one session: when somebody signs in again, here or in another tab as
// somebody else, it has to load anew. That is the only way to end all of it: what was typed, saves that wait, and
// answers that are still on their way.
export function watchSession(queryClient: QueryClient, { askAgain, loadAnew }: Watched): Watch {
  const me = hashKey(ME_KEY);
  let askedAt = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let owner: string | undefined;
  let isOfAnother = false;
  let askedAfter: string | null = null;
  let sureAfter = lastSignIn();
  const queue = createQueue();
  let isAsked = false;
  const isUnsure = () =>
    queryClient.getQueryData(ME_KEY) !== undefined &&
    owner !== undefined &&
    (isOfAnother || lastSignIn() !== sureAfter);
  const makeSure = () => {
    if (isAsked && askedAfter === lastSignIn()) return;
    askAgain();
  };
  window.addEventListener('storage', ({ key, newValue }) => {
    if (key === SIGNED_IN_KEY && newValue !== null && owner !== undefined) makeSure();
  });
  // Going back can show a page as it was, from the memory of the browser. It has heard of nothing since.
  window.addEventListener('pageshow', ({ persisted }) => {
    if (!persisted || owner === undefined) return;
    if (lastSignIn() === sureAfter) return askAgain();
    isOfAnother = true;
    loadAnew(false);
  });
  const answered = (id: string) => {
    const isOwn = signedInHere.has(queryClient);
    isOfAnother = owner !== undefined && (owner !== id || isOwn);
    if (isOfAnother) return loadAnew(isOwn);
    owner = id;
    sureAfter = askedAfter;
    signedInHere.delete(queryClient);
    if (isUnsure()) makeSure();
    else queue.go();
    sessionWorks(askedAt);
    clearTimeout(timer);
    const due = settlesAt();
    if (due === undefined) return;
    timer = setTimeout(() => settlesAt() !== undefined && askAgain(), due - Date.now());
  };
  queryClient.getQueryCache().subscribe((event) => {
    if (event.type !== 'updated' || event.query.queryHash !== me) return;
    const { action, query } = event;
    if (action.type === 'fetch') askedAt = Date.now();
    if (action.type === 'error') {
      isAsked = false;
      queue.fail(action.error);
    }
    if (action.type === 'success' && action.manual !== true) {
      isAsked = false;
      answered((query.state.data as Me).user.id);
    }
  });
  return {
    asks: () => {
      isAsked = true;
      askedAfter = lastSignIn();
    },
    untilSure: () => {
      if (!isUnsure()) return undefined;
      if (!isOfAnother) makeSure();
      return queue.wait();
    },
  };
}

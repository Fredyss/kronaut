import { hashKey, type QueryClient } from '@tanstack/react-query';
import { ME_KEY, type Me } from './me.ts';
import { createQueue, REFUSED } from './request-queue.ts';
import { sessionWorks, settlesAt } from './session-change.ts';

// Another value after every sign-in in this browser, and none after signing out. All tabs share the cookie, so a page
// that knows an older value can belong to somebody else by now.
export const SIGNED_IN_KEY = 'kronaut:signed-in';

// A question without an answer by then is asked anew. Longer than a request waits, or a slow answer would never count.
const ANSWER_MS = 30_000;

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
  // Nothing while the page is sure whose it is. Otherwise a request has to wait for the answer, and fails without it.
  untilSure(): Promise<void> | undefined;
}

// The last answer can come too early to settle a lost change.
function onceSettled(askAgain: () => void): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  return () => {
    clearTimeout(timer);
    const due = settlesAt();
    if (due === undefined) return;
    timer = setTimeout(() => settlesAt() !== undefined && askAgain(), due - Date.now());
  };
}

// Hears every answer of `/v1/me`. A page serves one session: when somebody signs in again, here or in another tab as
// somebody else, it has to load anew. That is the only way to end all of it: what was typed, saves that wait, and
// answers that are still on their way.
export function watchSession(queryClient: QueryClient, { askAgain, loadAnew }: Watched): Watch {
  const me = hashKey(ME_KEY);
  let askedAt = 0;
  let owner: string | undefined;
  let isOfAnother = false;
  let askedAfter: string | null = null;
  let sureAfter = lastSignIn();
  let waitsSince = 0;
  const queue = createQueue();
  const askOnceSettled = onceSettled(askAgain);
  const isUnsure = () =>
    owner !== undefined &&
    (isOfAnother || signedInHere.has(queryClient) || lastSignIn() !== sureAfter);
  const makeSure = () => {
    const isAsked = Date.now() - waitsSince < ANSWER_MS;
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
    loadAnew(false);
  });
  const answered = (id: string) => {
    const isOwn = signedInHere.has(queryClient);
    isOfAnother = owner !== undefined && (owner !== id || isOwn);
    if (isOfAnother) {
      // What the page waits for before it loads can wait here itself.
      queue.refuse();
      return loadAnew(isOwn);
    }
    owner = id;
    sureAfter = askedAfter;
    signedInHere.delete(queryClient);
    if (isUnsure()) makeSure();
    else queue.go();
    sessionWorks(askedAt);
    askOnceSettled();
  };
  queryClient.getQueryCache().subscribe((event) => {
    if (event.query.queryHash !== me) return;
    // The session has ended, or the next one has begun. Nobody hears the answer any more.
    if (event.type === 'removed') {
      waitsSince = 0;
      queue.refuse();
    }
    if (event.type !== 'updated') return;
    const { action, query } = event;
    if (action.type === 'fetch') askedAt = Date.now();
    if (action.type === 'error') {
      waitsSince = 0;
      queue.fail(action.error);
    }
    if (action.type === 'success' && action.manual !== true) {
      waitsSince = 0;
      answered((query.state.data as Me).user.id);
    }
  });
  return {
    asks: () => {
      waitsSince = Date.now();
      askedAfter = lastSignIn();
    },
    untilSure: () => {
      if (!isUnsure()) return undefined;
      if (isOfAnother) return Promise.reject(REFUSED);
      const answer = queue.wait();
      makeSure();
      return answer;
    },
  };
}

import { hashKey, type QueryClient } from '@tanstack/react-query';
import { ME_KEY, type Me } from './me.ts';
import { sessionWorks, settlesAt } from './session-change.ts';

export const SIGNED_IN_KEY = 'kronaut:signed-in';

const signedInHere = new WeakSet<QueryClient>();

// Every sign-in on this page goes through here. What the page before asked for is gone, also `/v1/me`. The other tabs
// have the same cookie, so they have to ask who is signed in before they send anything more.
export function startSession(queryClient: QueryClient): void {
  queryClient.clear();
  signedInHere.add(queryClient);
  try {
    localStorage.setItem(SIGNED_IN_KEY, crypto.randomUUID());
  } catch {}
}

interface Watched {
  // The last answer came too early to settle a lost change.
  askAgain(): void;
  // The page belongs to a session before this one.
  loadAnew(): void;
}

// Hears every answer of `/v1/me`. A page serves one session: when somebody signs in again, here or in another tab as
// somebody else, it has to load anew. That is the only way to end all of it: what was typed, saves that wait, and
// answers that are still on their way.
export function watchSession(queryClient: QueryClient, { askAgain, loadAnew }: Watched): void {
  const me = hashKey(ME_KEY);
  let askedAt = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let owner: string | undefined;
  window.addEventListener('storage', ({ key }) => {
    if (key === SIGNED_IN_KEY && owner !== undefined) askAgain();
  });
  queryClient.getQueryCache().subscribe((event) => {
    if (event.type !== 'updated' || event.query.queryHash !== me) return;
    if (event.action.type === 'fetch') askedAt = Date.now();
    if (event.action.type !== 'success' || event.action.manual === true) return;
    const { id } = (event.query.state.data as Me).user;
    if (owner !== undefined && (owner !== id || signedInHere.has(queryClient))) return loadAnew();
    owner = id;
    signedInHere.delete(queryClient);
    sessionWorks(askedAt);
    clearTimeout(timer);
    const due = settlesAt();
    if (due === undefined) return;
    timer = setTimeout(() => settlesAt() !== undefined && askAgain(), due - Date.now());
  });
}

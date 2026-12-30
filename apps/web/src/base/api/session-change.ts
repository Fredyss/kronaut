import { type QueryClient, useQueryClient } from '@tanstack/react-query';
import { isAmbiguous } from './errors.ts';

// A change of the password or of a second factor. Its answer carries the session's new cookie, so when the answer gets
// lost the next request is refused, and the sign-in page has to say what may have happened.
export type SessionChange = 'factor' | 'password';

interface Unsettled {
  readonly id: symbol;
  readonly change: SessionChange;
  readonly lost: boolean;
}

const KEY = ['session-change'] as const;

// Whether the server made the change is unknown.
export class LostAnswer extends Error {}

export function keepSessionChanges(queryClient: QueryClient): void {
  queryClient.setQueryDefaults(KEY, { gcTime: Number.POSITIVE_INFINITY });
}

function update(
  queryClient: QueryClient,
  next: (all: readonly Unsettled[]) => readonly Unsettled[],
) {
  queryClient.setQueryData<readonly Unsettled[]>(KEY, (all = []) => next(all));
}

export function unsettledChange(queryClient: QueryClient): SessionChange | null {
  return queryClient.getQueryData<readonly Unsettled[]>(KEY)?.at(-1)?.change ?? null;
}

// The session still works, so no lost answer held a new cookie.
export function sessionWorks(queryClient: QueryClient): void {
  update(queryClient, (all) => all.filter(({ lost }) => !lost));
}

export type Tracked = <T>(send: () => Promise<T>) => Promise<T>;

export function useTracked(change: SessionChange): Tracked {
  const queryClient = useQueryClient();
  return async (send) => {
    const id = Symbol(change);
    const forget = () => update(queryClient, (all) => all.filter((one) => one.id !== id));
    update(queryClient, (all) => [...all, { id, change, lost: false }]);
    try {
      const answer = await send();
      forget();
      return answer;
    } catch (error) {
      if (!isAmbiguous(error)) {
        forget();
        throw error;
      }
      update(queryClient, (all) =>
        all.map((one) => (one.id === id ? { ...one, lost: true } : one)),
      );
      throw new LostAnswer();
    }
  };
}

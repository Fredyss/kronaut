import { type QueryClient, useQueryClient } from '@tanstack/react-query';
import { isAmbiguous } from './errors.ts';

// A change of the password or of a second factor. Its answer carries the session's new cookie, so when the answer gets
// lost the next request is refused, and the sign-in page has to say what may have happened.
export type SessionChange = 'factor' | 'password';

interface Unsettled {
  readonly change: SessionChange;
  readonly lost: boolean;
}

const KEY = ['session-change'] as const;

// Whether the server made the change is unknown.
export class LostAnswer extends Error {}

export function keepSessionChanges(queryClient: QueryClient): void {
  queryClient.setQueryDefaults(KEY, { gcTime: Number.POSITIVE_INFINITY });
}

export function unsettledChange(queryClient: QueryClient): SessionChange | null {
  return queryClient.getQueryData<Unsettled>(KEY)?.change ?? null;
}

// The session still works, so no lost answer held a new cookie.
export function sessionWorks(queryClient: QueryClient): void {
  if (queryClient.getQueryData<Unsettled>(KEY)?.lost === true) {
    queryClient.removeQueries({ queryKey: KEY });
  }
}

export function useSendChange(change: SessionChange) {
  const queryClient = useQueryClient();
  return async <T>(send: () => Promise<T>): Promise<T> => {
    const before = queryClient.getQueryData<Unsettled>(KEY);
    const restore = () => {
      if (before === undefined) queryClient.removeQueries({ queryKey: KEY });
      else queryClient.setQueryData<Unsettled>(KEY, before);
    };
    queryClient.setQueryData<Unsettled>(KEY, { change, lost: false });
    try {
      const answer = await send();
      queryClient.removeQueries({ queryKey: KEY });
      return answer;
    } catch (error) {
      if (!isAmbiguous(error)) {
        restore();
        throw error;
      }
      queryClient.setQueryData<Unsettled>(KEY, { change, lost: true });
      throw new LostAnswer();
    }
  };
}

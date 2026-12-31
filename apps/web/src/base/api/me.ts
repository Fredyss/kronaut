import { type AuthMeResponse, authMe, type Client } from '@kronaut/sdk';
import { type QueryClient, queryOptions } from '@tanstack/react-query';

export type Me = AuthMeResponse;

export const ME_KEY = ['me'] as const;

export function meQuery(client: Client) {
  return queryOptions({
    queryKey: ME_KEY,
    queryFn: async () => (await authMe({ client })).data,
    staleTime: 60_000,
  });
}

// A save of the account can end after somebody else has signed in. It says and changes nothing then.
export function isSignedIn(queryClient: QueryClient, userId: string): boolean {
  return queryClient.getQueryData<Me>(ME_KEY)?.user.id === userId;
}

export function keepInAccount(
  queryClient: QueryClient,
  userId: string,
  saved: Partial<Me['user']>,
): void {
  queryClient.setQueryData(ME_KEY, (old: Me | undefined) =>
    old?.user.id === userId ? { ...old, user: { ...old.user, ...saved } } : old,
  );
}

// A question that was asked before a save can still bring what was there before it. Whoever waits for it gets the
// answer to this one.
export function askAccountAgain(queryClient: QueryClient, userId: string): void {
  if (!isSignedIn(queryClient, userId)) return;
  const account = queryClient.getQueryCache().find({ queryKey: ME_KEY });
  account?.fetch(undefined, { cancelRefetch: true }).catch(() => undefined);
}

const MANAGER_ROLES: ReadonlySet<string> = new Set(['owner', 'admin']);

export function isManager(role: string): boolean {
  return MANAGER_ROLES.has(role);
}

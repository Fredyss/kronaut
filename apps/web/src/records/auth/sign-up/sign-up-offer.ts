import { authSignUpOffer, type Client } from '@kronaut/sdk';
import { type QueryClient, queryOptions } from '@tanstack/react-query';
import { hasAccountHere } from './has-account.ts';

// After this long the sign-in form shows, with its own link for new people.
const WAIT_MS = 2000;

export function signUpOffer(client: Client) {
  return queryOptions({
    queryKey: ['sign-up-offer'],
    queryFn: async ({ signal }) => (await authSignUpOffer({ client, signal })).data,
    retry: false,
  });
}

// Whoever has signed in on this browser may use another address in Kronaut than at the door, so they aren't greeted as new.
export async function isNewHere(queryClient: QueryClient, client: Client): Promise<boolean> {
  if (hasAccountHere()) return false;
  const offer = await Promise.race([
    queryClient.fetchQuery(signUpOffer(client)).catch(() => null),
    new Promise<null>((resolve) => setTimeout(resolve, WAIT_MS, null)),
  ]);
  return offer?.state === 'new' || offer?.state === 'no_password';
}

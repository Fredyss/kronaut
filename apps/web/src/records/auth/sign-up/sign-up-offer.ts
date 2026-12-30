import { authSignUpOffer, type Client } from '@kronaut/sdk';
import { type QueryClient, queryOptions } from '@tanstack/react-query';
import { hasAccountHere } from './has-account.ts';

export function signUpOffer(client: Client) {
  return queryOptions({
    queryKey: ['sign-up-offer'],
    queryFn: async ({ signal }) => (await authSignUpOffer({ client, signal })).data,
    retry: false,
  });
}

// Whoever has signed in on this browser may use another address in Kronaut than at the door, so they aren't greeted as new.
export async function isNewHere(queryClient: QueryClient, client: Client): Promise<boolean> {
  const offer = await queryClient.fetchQuery(signUpOffer(client)).catch(() => null);
  return !hasAccountHere() && (offer?.state === 'new' || offer?.state === 'no_password');
}

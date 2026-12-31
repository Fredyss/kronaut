import { authSignUpOffer, type Client } from '@kronaut/sdk';
import { type QueryClient, queryOptions } from '@tanstack/react-query';
import { redirect } from '@tanstack/react-router';
import { ME_KEY } from '../../../base/api/me.ts';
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

const SIGNED_UP = ['signed-up'];

// The account is there before the next page is, so nothing may ask for it again meanwhile.
export function rememberSignUp(queryClient: QueryClient): void {
  queryClient.setQueryData(SIGNED_UP, true);
}

export function hasSignedUp(queryClient: QueryClient): boolean {
  return queryClient.getQueryData(SIGNED_UP) !== undefined;
}

export function skipWhenSignedUp(queryClient: QueryClient): void {
  if (queryClient.getQueryData(ME_KEY) !== undefined) throw redirect({ to: '/', replace: true });
  if (!hasSignedUp(queryClient)) return;
  throw redirect({ to: '/second-factor', replace: true, state: { hasSignedUp: true } });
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

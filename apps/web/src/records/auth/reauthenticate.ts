import { authReauthenticate } from '@kronaut/sdk';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useApiClient } from '../../base/api/client.ts';
import { ME_KEY } from '../../base/api/me.ts';
import type { Proof } from './second-factor.ts';

export function useReauthenticate() {
  const client = useApiClient();
  const queryClient = useQueryClient();
  return useMutation({
    gcTime: 0,
    // Otherwise the password goes out by itself once the connection is back, and what it was asked for with it.
    networkMode: 'always',
    mutationFn: async (body: Proof) => (await authReauthenticate({ client, body })).data,
    meta: { authAttempt: true },
    onError: () => queryClient.invalidateQueries({ queryKey: ME_KEY }),
  });
}

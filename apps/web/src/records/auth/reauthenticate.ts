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
    mutationFn: async (body: Proof) => (await authReauthenticate({ client, body })).data,
    meta: { authAttempt: true },
    onError: () => queryClient.invalidateQueries({ queryKey: ME_KEY }),
  });
}

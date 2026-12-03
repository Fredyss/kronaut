import { authReauthenticate } from '@kronaut/sdk';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useApiClient } from '../../base/api/client.ts';
import { ME_KEY } from '../../base/api/me.ts';

export function useReauthenticate() {
  const client = useApiClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (password: string) =>
      (await authReauthenticate({ client, body: { password } })).data,
    meta: { authAttempt: true },
    onError: () => queryClient.invalidateQueries({ queryKey: ME_KEY }),
  });
}

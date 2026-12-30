import { authPasskeyProofOptions } from '@kronaut/sdk';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useApiClient } from '../../base/api/client.ts';
import { ME_KEY } from '../../base/api/me.ts';
import type { PasskeyProof } from './second-factor.ts';

// A closed browser window and a passkey that didn't work look the same here, so nothing is remembered: asking again
// starts with a new challenge.
export function usePasskeyPrompt() {
  const client = useApiClient();
  const queryClient = useQueryClient();
  return useMutation({
    gcTime: 0,
    mutationFn: async (): Promise<PasskeyProof> => {
      const { askForPasskey } = await import('./passkey-browser.ts');
      const { data } = await authPasskeyProofOptions({ client });
      return { passkey: await askForPasskey(data.options) };
    },
    onError: () => {
      void queryClient.invalidateQueries({ queryKey: ME_KEY });
    },
  });
}

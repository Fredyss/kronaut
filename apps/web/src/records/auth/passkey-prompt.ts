import { authPasskeyProofOptions } from '@kronaut/sdk';
import { useMutation } from '@tanstack/react-query';
import { useApiClient } from '../../base/api/client.ts';
import type { PasskeyProof } from './second-factor.ts';

// A closed browser window and a passkey that didn't work look the same here, so nothing is remembered: asking again
// starts with a new challenge.
export function usePasskeyPrompt() {
  const client = useApiClient();
  return useMutation({
    gcTime: 0,
    mutationFn: async (): Promise<PasskeyProof> => {
      const { startAuthentication } = await import('./passkey-browser.ts');
      const { data } = await authPasskeyProofOptions({ client });
      const { id, rawId, type, response } = await startAuthentication({
        optionsJSON: data.options,
      });
      const { clientDataJSON, authenticatorData, signature, userHandle } = response;
      const signed = { clientDataJSON, authenticatorData, signature };
      return {
        passkey: {
          ...{ id, rawId, type },
          response: userHandle === undefined ? signed : { ...signed, userHandle },
        },
      };
    },
  });
}

import { authPasskeyProofOptions } from '@kronaut/sdk';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useApiClient } from '../../base/api/client.ts';
import { errorCode, errorStatus, isUnauthenticated } from '../../base/api/errors.ts';
import { ME_KEY } from '../../base/api/me.ts';
import { apiErrorMessage } from '../../base/locale/api-errors.ts';
import { m } from '../../base/locale/i18n.ts';
import { usePasskeyWindow } from './passkey-window.ts';
import type { PasskeyProof } from './second-factor.ts';

export function promptProblem(error: Error): string {
  if (errorStatus(error) === 0) return apiErrorMessage(errorCode(error));
  return isUnauthenticated(error) ? m.error_try_again() : m.reauth_passkey_failed();
}

// A closed browser window and a passkey that didn't work look the same here, so nothing is remembered: asking again
// starts with a new challenge.
export function usePasskeyPrompt() {
  const client = useApiClient();
  const queryClient = useQueryClient();
  const inWindow = usePasskeyWindow();
  return useMutation({
    gcTime: 0,
    // Offline it fails at once. Otherwise the window would open later, also after the form was closed.
    networkMode: 'always',
    meta: { isProof: true },
    mutationFn: async (): Promise<PasskeyProof> => ({
      passkey: await inWindow(
        async () => (await authPasskeyProofOptions({ client })).data.options,
        (browser, options) => browser.askForPasskey(options),
      ),
    }),
    onError: () => {
      void queryClient.invalidateQueries({ queryKey: ME_KEY });
    },
  });
}

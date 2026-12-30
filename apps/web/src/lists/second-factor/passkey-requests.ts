import {
  type AuthPasskeyOptionsResponse,
  type AuthPasskeysResponse,
  authPasskeyAdd,
  authPasskeyOptions,
  authPasskeyRemove,
  authPasskeyRename,
  authPasskeys,
} from '@kronaut/sdk';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useApiClient } from '../../base/api/client.ts';
import {
  detailCodes,
  errorCode,
  errorStatus,
  isAmbiguous,
  isUnauthenticated,
} from '../../base/api/errors.ts';
import { apiErrorMessage } from '../../base/locale/api-errors.ts';
import { m } from '../../i18n/account.ts';
import type { Proof } from '../../records/auth/second-factor.ts';
import { type Codes, PASSKEYS_KEY, STORES_FACTOR, useRefresh } from './requests.ts';

export type Passkey = AuthPasskeysResponse['items'][number];
export type NewPasskeyOptions = AuthPasskeyOptionsResponse['options'];

export function usePasskeys() {
  const client = useApiClient();
  return useQuery({
    queryKey: PASSKEYS_KEY,
    queryFn: async () => (await authPasskeys({ client })).data,
  });
}

// The server's 409 says which of the two it is, and any other keeps its general text.
export function addConflict(error: unknown): string | null {
  const codes = detailCodes(error);
  if (codes.includes('passkey_limit')) return m.passkey_limit();
  return codes.includes('passkey_no_host') ? m.factor_no_host() : null;
}

function isExpired(error: unknown): boolean {
  const codes = detailCodes(error);
  return ['setup_expired', 'proof_needed', 'setup_link_needed'].some((code) =>
    codes.includes(code),
  );
}

// Whether the passkey is stored is unknown. The challenge doesn't name it, so trying again with the same one would make
// the device replace it with a key that Kronaut refuses.
class LostAnswer extends Error {}

function restartReason(error: unknown): string | null {
  if (error instanceof LostAnswer) return m.passkey_maybe_made();
  return isExpired(error) ? m.factor_setup_expired() : null;
}

export function makeProblem(error: unknown): string | null {
  if (error === null || restartReason(error) !== null || isUnauthenticated(error)) return null;
  const codes = detailCodes(error);
  if (codes.includes('passkey_unsupported')) return m.passkey_unsupported();
  if (codes.includes('passkey_refused')) return m.passkey_refused();
  const conflict = addConflict(error);
  if (conflict !== null) return conflict;
  if (error instanceof Error && error.name === 'InvalidStateError') return m.passkey_exists();
  return errorStatus(error) === null ? m.passkey_not_made() : apiErrorMessage(errorCode(error));
}

export function useNewPasskeyOptions(onOptions: (options: NewPasskeyOptions) => void) {
  const client = useApiClient();
  const refresh = useRefresh();
  return useMutation({
    gcTime: 0,
    mutationFn: async (proof: Proof) =>
      (await authPasskeyOptions({ client, body: proof })).data.options,
    onSuccess: onOptions,
    onError: refresh,
  });
}

interface Wanted {
  readonly name: string;
  // Null while the session may add one without proof: then each try asks for a new challenge.
  readonly options: NewPasskeyOptions | null;
}

interface MakePasskey {
  onMade(codes: Codes): void;
  onRestart(reason: string): void;
}

export function useMakePasskey({ onMade, onRestart }: MakePasskey) {
  const client = useApiClient();
  const refresh = useRefresh();
  return useMutation({
    gcTime: 0,
    mutationKey: STORES_FACTOR,
    mutationFn: async ({ name, options }: Wanted) => {
      const { makePasskey } = await import('../../records/auth/passkey-browser.ts');
      const asked = options ?? (await authPasskeyOptions({ client, body: {} })).data.options;
      const passkey = await makePasskey(asked);
      try {
        return (await authPasskeyAdd({ client, body: { passkey, name } })).data.recoveryCodes;
      } catch (error) {
        throw isAmbiguous(error) ? new LostAnswer() : error;
      }
    },
    onSuccess: onMade,
    // Not on the call: a refresh can take the form away before the call would hear of it.
    onError: (error) => {
      const reason = restartReason(error);
      if (reason !== null) onRestart(reason);
    },
    onSettled: refresh,
  });
}

export function useRenamePasskey(id: string, onRenamed: () => void) {
  const client = useApiClient();
  const refresh = useRefresh();
  return useMutation({
    gcTime: 0,
    mutationFn: async (body: Proof & { readonly name: string }) => {
      await authPasskeyRename({ client, path: { passkeyId: id }, body });
    },
    onSuccess: onRenamed,
    onSettled: refresh,
  });
}

export function useRemovePasskey(id: string, onRemoved: (codes: Codes) => void) {
  const client = useApiClient();
  const refresh = useRefresh();
  return useMutation({
    gcTime: 0,
    mutationFn: async (body: Proof) =>
      (await authPasskeyRemove({ client, path: { passkeyId: id }, body })).data.recoveryCodes,
    onSuccess: onRemoved,
    onSettled: refresh,
  });
}

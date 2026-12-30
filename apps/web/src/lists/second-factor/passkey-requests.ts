import {
  type AuthPasskeyAddData,
  type AuthPasskeyOptionsResponse,
  type AuthPasskeysResponse,
  authPasskeyAdd,
  authPasskeyOptions,
  authPasskeyRemove,
  authPasskeyRename,
  authPasskeys,
} from '@kronaut/sdk';
import { toast } from '@kronaut/ui';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useApiClient } from '../../base/api/client.ts';
import { detailCodes, errorCode, errorStatus, isUnauthenticated } from '../../base/api/errors.ts';
import { LostAnswer } from '../../base/api/session-change.ts';
import { apiErrorMessage } from '../../base/locale/api-errors.ts';
import { m as shell } from '../../base/locale/i18n.ts';
import { m } from '../../i18n/account.ts';
import { usePasskeyWindow } from '../../records/auth/passkey-window.ts';
import type { Proof } from '../../records/auth/second-factor.ts';
import {
  ASK,
  type Codes,
  type OnChanged,
  PASSKEYS_KEY,
  useFactorChange,
  useRefresh,
  whenLost,
} from './factor-change.ts';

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

// A challenge doesn't name a passkey that was stored after it was made. So trying again with the same one after a lost
// answer would make the device replace that passkey with a key that Kronaut refuses.
function restartReason(error: unknown): string | null {
  if (error instanceof LostAnswer) return m.passkey_maybe_made();
  return isExpired(error) ? m.factor_setup_expired() : null;
}

export function makeProblem(error: unknown): string | null {
  if (error === null || restartReason(error) !== null) return null;
  if (isUnauthenticated(error)) return shell.error_try_again();
  const codes = detailCodes(error);
  if (codes.includes('passkey_unsupported')) return m.passkey_unsupported();
  if (codes.includes('passkey_refused')) return m.passkey_refused();
  const conflict = addConflict(error);
  if (conflict !== null) return conflict;
  if (error instanceof Error && error.name === 'InvalidStateError') return m.passkey_exists();
  return errorStatus(error) === null ? m.passkey_not_made() : apiErrorMessage(errorCode(error));
}

export function useNewPasskeyOptions() {
  const client = useApiClient();
  const refresh = useRefresh();
  return useMutation({
    ...ASK,
    mutationFn: async (proof: Proof) =>
      (await authPasskeyOptions({ client, body: proof })).data.options,
    onError: refresh,
  });
}

type MadePasskey = AuthPasskeyAddData['body']['passkey'];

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
  const inWindow = usePasskeyWindow();
  const onFailed = (error: Error) => {
    const reason = restartReason(error);
    if (reason !== null) onRestart(reason);
  };
  const device = useMutation({
    ...ASK,
    mutationFn: async ({ name, options }: Wanted) => ({
      name,
      passkey: await inWindow(
        async () => options ?? (await authPasskeyOptions({ client, body: {} })).data.options,
        (browser, asked) => browser.makePasskey(asked),
      ),
    }),
    onError: refresh,
  });
  const add = useFactorChange({
    send: async (body: { readonly name: string; readonly passkey: MadePasskey }) =>
      (await authPasskeyAdd({ client, body })).data.recoveryCodes,
    onCodes: onMade,
    onFailed,
  });
  return {
    // On the call, so that nothing is sent for a person who has left, and a late refusal can't replace a later step.
    make: (wanted: Wanted) =>
      device.mutate(wanted, { onSuccess: (made) => add.mutate(made), onError: onFailed }),
    isPending: device.isPending || add.isPending,
    isAdding: add.isPending,
    error: device.error ?? add.error,
  };
}

export function useRenamePasskey(id: string) {
  const client = useApiClient();
  const refresh = useRefresh();
  return useMutation({
    ...ASK,
    mutationFn: async (body: Proof & { readonly name: string }) => {
      await authPasskeyRename({ client, path: { passkeyId: id }, body });
    },
    onSuccess: () => void toast(m.passkey_renamed()),
    onSettled: refresh,
  });
}

export function useRemovePasskey(id: string, { onCodes, onLost }: OnChanged<Codes>) {
  const client = useApiClient();
  return useFactorChange({
    send: async (body: Proof) =>
      (await authPasskeyRemove({ client, path: { passkeyId: id }, body })).data.recoveryCodes,
    onCodes,
    onFailed: whenLost(onLost),
  });
}

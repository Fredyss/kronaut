import {
  type AuthTotpStartResponse,
  authRecoveryCodes,
  authSetupLink,
  authTotpConfirm,
  authTotpRemove,
  authTotpStart,
} from '@kronaut/sdk';
import { useMutation } from '@tanstack/react-query';
import { useApiClient } from '../../base/api/client.ts';
import { detailCodes, errorCode, isUnauthenticated } from '../../base/api/errors.ts';
import { LostAnswer, useSendChange } from '../../base/api/session-change.ts';
import { apiErrorMessage } from '../../base/locale/api-errors.ts';
import { m as shell } from '../../base/locale/i18n.ts';
import { m } from '../../i18n/account.ts';
import type { Proof } from '../../records/auth/second-factor.ts';
import {
  type Codes,
  type OnChanged,
  useFactorChange,
  useRefresh,
  whenLost,
} from './factor-change.ts';

export type StartedSetup = AuthTotpStartResponse;

export function proofProblem(error: unknown): string | null {
  if (error === null || error instanceof LostAnswer || isUnauthenticated(error)) return null;
  const codes = detailCodes(error);
  // The page then asks for the proof, or says why none works, so there is nothing to add.
  if (codes.includes('proof_needed')) return null;
  if (codes.includes('passkey_refused')) return shell.reauth_passkey_failed();
  if (codes.includes('incorrect')) return m.account_password_or_code_incorrect();
  if (codes.includes('second_factor_needed')) return m.factor_needed();
  if (codes.includes('setup_link_needed')) return m.factor_right_over();
  return apiErrorMessage(errorCode(error));
}

export function useSetupLink() {
  const client = useApiClient();
  return useMutation({
    gcTime: 0,
    mutationFn: async () => (await authSetupLink({ client })).data.mailed,
  });
}

export function useStart(onStarted: (started: StartedSetup) => void) {
  const client = useApiClient();
  const refresh = useRefresh();
  return useMutation({
    gcTime: 0,
    mutationFn: async (proof: Proof | null) =>
      (await authTotpStart({ client, body: proof ?? {} })).data,
    onSuccess: onStarted,
    onError: refresh,
  });
}

interface OnConfirmed {
  onCodes(codes: Codes): void;
  onRestart(reason: string): void;
}

export function useConfirm({ onCodes, onRestart }: OnConfirmed) {
  const client = useApiClient();
  const sendChange = useSendChange('factor');
  return useFactorChange({
    send: async (body: { readonly setup: string; readonly code: string }) =>
      (await sendChange(() => authTotpConfirm({ client, body }))).data.recoveryCodes,
    onCodes,
    onFailed: (error) => {
      if (error instanceof LostAnswer) onRestart(m.factor_maybe_on());
      else if (detailCodes(error).includes('setup_expired')) onRestart(m.factor_setup_expired());
    },
  });
}

export function useRenewCodes({ onCodes, onLost }: OnChanged<readonly string[]>) {
  const client = useApiClient();
  const sendChange = useSendChange('factor');
  return useFactorChange({
    send: async (body: Proof) =>
      (await sendChange(() => authRecoveryCodes({ client, body }))).data.recoveryCodes,
    onCodes,
    onFailed: whenLost(onLost),
  });
}

export function useRemoveApp({ onCodes, onLost }: OnChanged<Codes>) {
  const client = useApiClient();
  const sendChange = useSendChange('factor');
  return useFactorChange({
    send: async (body: Proof) =>
      (await sendChange(() => authTotpRemove({ client, body }))).data.recoveryCodes,
    onCodes,
    onFailed: whenLost(onLost),
  });
}

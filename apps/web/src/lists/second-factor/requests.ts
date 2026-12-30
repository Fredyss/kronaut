import {
  type AuthTotpStartResponse,
  authRecoveryCodes,
  authSetupLink,
  authTotpConfirm,
  authTotpRemove,
  authTotpStart,
} from '@kronaut/sdk';
import { useIsMutating, useMutation, useQueryClient } from '@tanstack/react-query';
import { useApiClient } from '../../base/api/client.ts';
import { detailCodes, errorCode, isUnauthenticated } from '../../base/api/errors.ts';
import { ME_KEY } from '../../base/api/me.ts';
import { apiErrorMessage } from '../../base/locale/api-errors.ts';
import { m as shell } from '../../base/locale/i18n.ts';
import { m } from '../../i18n/account.ts';
import type { Proof } from '../../records/auth/second-factor.ts';

// Null when nothing about the recovery codes changed.
export type Codes = readonly string[] | null;

export const PASSKEYS_KEY = ['passkeys'] as const;

// What stores a new factor, and may answer with recovery codes that are shown only once.
export const STORES_FACTOR = ['stores-factor'] as const;

export function useIsStoring(): boolean {
  return useIsMutating({ mutationKey: STORES_FACTOR }) > 0;
}

export type StartedSetup = AuthTotpStartResponse;

export function proofProblem(error: unknown): string | null {
  if (error === null || isUnauthenticated(error)) return null;
  const codes = detailCodes(error);
  // The page then asks for the proof, or says why none works, so there is nothing to add.
  if (codes.includes('proof_needed')) return null;
  if (codes.includes('passkey_refused')) return shell.reauth_passkey_failed();
  if (codes.includes('incorrect')) return m.account_password_or_code_incorrect();
  if (codes.includes('second_factor_needed')) return m.factor_needed();
  if (codes.includes('setup_link_needed')) return m.factor_right_over();
  return apiErrorMessage(errorCode(error));
}

export function useRefresh() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all(
      [ME_KEY, PASSKEYS_KEY].map((queryKey) => queryClient.invalidateQueries({ queryKey })),
    );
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

export function useConfirm(onCodes: (codes: Codes) => void) {
  const client = useApiClient();
  const refresh = useRefresh();
  return useMutation({
    gcTime: 0,
    mutationKey: STORES_FACTOR,
    mutationFn: async (body: { readonly setup: string; readonly code: string }) =>
      (await authTotpConfirm({ client, body })).data.recoveryCodes,
    onSuccess: onCodes,
    onSettled: refresh,
  });
}

export function useRenewCodes(onCodes: (codes: readonly string[]) => void) {
  const client = useApiClient();
  const refresh = useRefresh();
  return useMutation({
    gcTime: 0,
    mutationFn: async (body: Proof) =>
      (await authRecoveryCodes({ client, body })).data.recoveryCodes,
    onSuccess: onCodes,
    onSettled: refresh,
  });
}

export function useRemoveApp(onRemoved: (codes: Codes) => void) {
  const client = useApiClient();
  const refresh = useRefresh();
  return useMutation({
    gcTime: 0,
    mutationFn: async (body: Proof) => (await authTotpRemove({ client, body })).data.recoveryCodes,
    onSuccess: onRemoved,
    onSettled: refresh,
  });
}

import {
  type AuthTotpStartResponse,
  authRecoveryCodes,
  authSetupLink,
  authTotpConfirm,
  authTotpRemove,
  authTotpStart,
} from '@kronaut/sdk';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useApiClient } from '../../base/api/client.ts';
import { detailCodes, errorCode, isUnauthenticated } from '../../base/api/errors.ts';
import { ME_KEY } from '../../base/api/me.ts';
import { apiErrorMessage } from '../../base/locale/api-errors.ts';
import { m } from '../../i18n/settings.ts';

export interface FactorProof {
  readonly password: string;
  readonly code: string;
}

export type StartedSetup = AuthTotpStartResponse;

export function proofProblem(error: unknown): string | null {
  if (error === null || isUnauthenticated(error)) return null;
  const codes = detailCodes(error);
  // The page then asks for the proof, or says why none works, so there is nothing to add.
  if (codes.includes('proof_needed')) return null;
  if (codes.includes('incorrect')) return m.settings_password_or_code_incorrect();
  if (codes.includes('second_factor_needed')) return m.factor_needed();
  if (codes.includes('setup_link_needed')) return m.factor_right_over();
  return apiErrorMessage(errorCode(error));
}

function useRefreshMe() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: ME_KEY });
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
  const refresh = useRefreshMe();
  return useMutation({
    gcTime: 0,
    mutationFn: async (proof: FactorProof | null) =>
      (await authTotpStart({ client, body: proof ?? {} })).data,
    onSuccess: onStarted,
    onError: refresh,
  });
}

export function useConfirm(onCodes: (codes: readonly string[]) => void) {
  const client = useApiClient();
  const refresh = useRefreshMe();
  return useMutation({
    gcTime: 0,
    mutationFn: async (body: { readonly setup: string; readonly code: string }) =>
      (await authTotpConfirm({ client, body })).data.recoveryCodes,
    onSuccess: onCodes,
    onSettled: refresh,
  });
}

export function useRenewCodes(onCodes: (codes: readonly string[]) => void) {
  const client = useApiClient();
  const refresh = useRefreshMe();
  return useMutation({
    gcTime: 0,
    mutationFn: async (body: FactorProof) =>
      (await authRecoveryCodes({ client, body })).data.recoveryCodes,
    onSuccess: onCodes,
    onSettled: refresh,
  });
}

export function useRemove(onRemoved: () => void) {
  const client = useApiClient();
  const refresh = useRefreshMe();
  return useMutation({
    gcTime: 0,
    mutationFn: async (body: FactorProof) => {
      await authTotpRemove({ client, body });
    },
    onSuccess: onRemoved,
    onSettled: refresh,
  });
}

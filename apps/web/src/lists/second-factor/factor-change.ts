import { useQueryClient } from '@tanstack/react-query';
import { ME_KEY } from '../../base/api/me.ts';
import { LostAnswer } from '../../base/api/session-change.ts';
import { useSignInChange } from '../../base/ui/sign-in-change.ts';

// Null when nothing about the recovery codes changed.
export type Codes = readonly string[] | null;

export const PASSKEYS_KEY = ['passkeys'] as const;

// Offline a request fails at once. Otherwise it would be sent later, also after its form was closed.
export const ASK = { gcTime: 0, networkMode: 'always', meta: { isProof: true } } as const;

// Nobody waits for it: a mutation that did would hide its own error until then.
export function useRefresh(): () => void {
  const queryClient = useQueryClient();
  return () => {
    for (const queryKey of [ME_KEY, PASSKEYS_KEY]) void queryClient.invalidateQueries({ queryKey });
  };
}

interface FactorChange<V, C> {
  readonly send: (values: V) => Promise<C>;
  onCodes(codes: C): void;
  onFailed(error: Error): void;
}

export function useFactorChange<V, C>({ send, onCodes, onFailed }: FactorChange<V, C>) {
  const refresh = useRefresh();
  return useSignInChange({ change: 'factor', send, onDone: onCodes, onFailed, refresh });
}

export interface OnChanged<C> {
  onCodes(codes: C): void;
  onLost(): void;
}

export function whenLost(onLost: () => void) {
  return (error: Error) => {
    if (error instanceof LostAnswer) onLost();
  };
}

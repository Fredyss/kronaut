import { toast } from '@kronaut/ui';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { ME_KEY } from '../../base/api/me.ts';
import { LostAnswer } from '../../base/api/session-change.ts';
import { useStayWhile } from '../../base/ui/use-stay.ts';
import { m } from '../../i18n/account.ts';

// Null when nothing about the recovery codes changed.
export type Codes = readonly string[] | null;

export const PASSKEYS_KEY = ['passkeys'] as const;

export function useRefresh() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all(
      [ME_KEY, PASSKEYS_KEY].map((queryKey) => queryClient.invalidateQueries({ queryKey })),
    );
}

interface FactorChange<V, C> {
  readonly send: (values: V) => Promise<C>;
  onCodes(codes: C): void;
  onFailed(error: Error): void;
}

// A change that can answer with recovery codes.
export function useFactorChange<V, C>({ send, onCodes, onFailed }: FactorChange<V, C>) {
  const refresh = useRefresh();
  // isPending would hold the page longer, until the refresh after the answer has ended too.
  const [isUnanswered, setIsUnanswered] = useState(false);
  const change = useMutation({
    gcTime: 0,
    // Offline it fails at once. Otherwise it would wait for the network, and hold the page until then.
    networkMode: 'always',
    mutationFn: async (values: V) => {
      setIsUnanswered(true);
      try {
        return await send(values);
      } finally {
        setIsUnanswered(false);
      }
    },
    onSuccess: onCodes,
    // Not on the call: a refresh can take the form away before the call would hear of it.
    onError: onFailed,
    onSettled: refresh,
  });
  useStayWhile(isUnanswered, () => toast(m.factor_wait()));
  return change;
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

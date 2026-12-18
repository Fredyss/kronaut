import type { Client } from '@kronaut/sdk';
import { toast } from '@kronaut/ui';
import {
  type QueryKey,
  type UseMutationResult,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query';
import { useApiClient } from './client.ts';
import { type Failure, failureOf, type Says } from './write-failure.ts';
import { type KeyedRequest, useWriteKeys, type WriteKind, type WriteRequest } from './write-key.ts';

type Route<R extends WriteRequest, T> = (
  client: Client,
  keyed: KeyedRequest<R>,
) => Promise<{ readonly data: T }>;

interface KeyedSpec<I, R extends WriteRequest, T> {
  readonly kind: WriteKind;
  readonly request: (input: I) => R;
  readonly route: Route<R, T>;
  readonly target?: (input: I) => string;
}

interface WriteEffects<I, T> {
  readonly refresh: (input: I) => readonly QueryKey[];
  readonly done?: (result: T, input: I) => unknown;
  readonly report: 'toast' | 'inline';
  readonly says?: Says;
}

type KeyedWrite<I, T> = UseMutationResult<T, unknown, I> & {
  readonly failure: Failure | null;
  readonly retrySafe: boolean;
  retry(): void;
};

// Resending these can't double the effect; copy and repeatable-create can, once their window ends.
const SAFE_RETRY: ReadonlySet<WriteKind> = new Set(['create', 'delete', 'replace']);

function reported(error: unknown, says: Says | undefined, unsettled: boolean): void {
  const failure = failureOf(error, says, unsettled);
  if (failure.class !== 'reauth') toast(failure.text, 'destructive');
}

// I defaults to void so a write without input is sent with mutate().
export function useKeyedWrite<I = void, R extends WriteRequest = WriteRequest, T = unknown>(
  spec: KeyedSpec<I, R, T>,
  effects: WriteEffects<I, T>,
): KeyedWrite<I, T> {
  const client = useApiClient();
  const queryClient = useQueryClient();
  const keyFor = useWriteKeys(spec.kind);
  const keyOf = (input: I) => keyFor(spec.target?.(input) ?? '');
  const mutation = useMutation<T, unknown, I>({
    mutationFn: async (input) => {
      const request = spec.request(input);
      return (await keyOf(input).send(request, (keyed) => spec.route(client, keyed))).data;
    },
    onSuccess: async (result, input) => {
      keyOf(input).done();
      await effects.done?.(result, input);
    },
    onError: (error, input) => {
      const key = keyOf(input);
      key.failed(error);
      if (effects.report === 'toast') reported(error, effects.says, key.unsettled());
    },
    onSettled: (_result, _error, input) =>
      Promise.all(
        effects.refresh(input).map((queryKey) => queryClient.invalidateQueries({ queryKey })),
      ),
  });
  const failure = mutation.isError
    ? failureOf(mutation.error, effects.says, keyOf(mutation.variables as I).unsettled())
    : null;
  const retry = () => {
    if (mutation.isError) mutation.mutate(mutation.variables as I);
  };
  return { ...mutation, failure, retrySafe: SAFE_RETRY.has(spec.kind), retry };
}

import { toast } from '@kronaut/ui';
import { useMutation } from '@tanstack/react-query';
import { flushSync } from 'react-dom';
import type { SessionChange } from '../api/session-change.ts';
import { m } from '../locale/i18n.ts';
import { trackChange } from './track-change.ts';
import { isBusy, startHold } from './use-stay.ts';

interface SignInChange<V, R> {
  readonly change: SessionChange;
  // Only the request that makes the change: what comes before it can't get lost, and mustn't hold the page.
  readonly send: (values: V) => Promise<R>;
  onDone(result: R): void;
  onFailed(error: Error): void;
  // Isn't waited for, so a slow one can't hide the answer or hold the page.
  refresh(): void;
}

const sayWait = () => void toast(m.change_wait());

// A change of the password or of a second factor. It keeps the person on the page until the answer is there.
export function useSignInChange<V, R>(of: SignInChange<V, R>) {
  const { mutate, isPending, error } = useMutation({
    gcTime: 0,
    // Offline it fails at once. Otherwise it would wait for the network, and hold the page until then.
    networkMode: 'always',
    onMutate: () => startHold('change', sayWait),
    mutationFn: (values: V) => trackChange(of.change, () => of.send(values)),
    // Not on the call: a refresh can take the form away before the call would hear of it.
    // Drawn at once, so that what it shows holds the page before the change lets go of it.
    onSuccess: (result) => flushSync(() => of.onDone(result)),
    onError: (failed) => flushSync(() => of.onFailed(failed)),
    onSettled: (_result, _error, _values, letGo) => {
      of.refresh();
      letGo?.();
    },
  });
  return {
    // One at a time: the first ends the session that a second one would use. A form can't start one while another
    // runs, but its passkey can have been asked for before.
    mutate: (...call: Parameters<typeof mutate>) => (isBusy() ? sayWait() : mutate(...call)),
    isPending,
    error,
  };
}

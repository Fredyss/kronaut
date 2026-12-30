import { toast } from '@kronaut/ui';
import { useMutation } from '@tanstack/react-query';
import { type SessionChange, trackChange } from '../api/session-change.ts';
import { m } from '../locale/i18n.ts';
import { useStayWhile } from './use-stay.ts';

interface SignInChange<V, R> {
  readonly change: SessionChange;
  // Only the request that makes the change: what comes before it can't get lost, and mustn't hold the page.
  readonly send: (values: V) => Promise<R>;
  onDone(result: R): void;
  onFailed(error: Error): void;
  // Isn't waited for, so a slow one can't hide the answer or hold the page.
  refresh(): void;
}

// A change of the password or of a second factor. It keeps the person on the page until the answer is there.
export function useSignInChange<V, R>(of: SignInChange<V, R>) {
  const change = useMutation({
    gcTime: 0,
    // Offline it fails at once. Otherwise it would wait for the network, and hold the page until then.
    networkMode: 'always',
    // One after another: the first ends the session that a second one at the same time would use.
    scope: { id: 'sign-in-change' },
    mutationFn: (values: V) => trackChange(of.change, () => of.send(values)),
    // Not on the call: a refresh can take the form away before the call would hear of it.
    onSuccess: (result) => of.onDone(result),
    onError: (error) => of.onFailed(error),
    onSettled: () => of.refresh(),
  });
  useStayWhile(change.isPending ? 'change' : null, () => toast(m.change_wait()));
  return change;
}

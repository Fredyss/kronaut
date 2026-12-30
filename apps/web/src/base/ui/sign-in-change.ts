import { toast } from '@kronaut/ui';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { type SessionChange, type Tracked, useTracked } from '../api/session-change.ts';
import { m } from '../locale/i18n.ts';
import { useStayWhile } from './use-stay.ts';

interface SignInChange<V, R> {
  readonly change: SessionChange;
  // Wraps only the request that makes the change in `tracked`: what comes before it can't get lost.
  readonly send: (values: V, tracked: Tracked) => Promise<R>;
  onDone(result: R): void;
  onFailed(error: Error): void;
  refresh(): Promise<unknown>;
}

// A change of the password or of a second factor. It keeps the person on the page until the answer is there.
export function useSignInChange<V, R>(of: SignInChange<V, R>) {
  const tracked = useTracked(of.change);
  // isPending would hold the page longer, until the refresh after the answer has ended too.
  const [isUnanswered, setIsUnanswered] = useState(false);
  const change = useMutation({
    gcTime: 0,
    // Offline it fails at once. Otherwise it would wait for the network, and hold the page until then.
    networkMode: 'always',
    onMutate: () => setIsUnanswered(true),
    mutationFn: (values: V) => of.send(values, tracked),
    // Not on the call: a refresh can take the form away before the call would hear of it.
    onSuccess: (result) => {
      of.onDone(result);
      setIsUnanswered(false);
    },
    onError: (error) => {
      of.onFailed(error);
      setIsUnanswered(false);
    },
    onSettled: () => of.refresh(),
  });
  useStayWhile(isUnanswered ? 'change' : null, () => toast(m.change_wait()));
  return change;
}

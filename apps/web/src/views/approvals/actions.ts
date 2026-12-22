import { approvalsDecide } from '@kronaut/sdk';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { useApiClient } from '../../base/api/client.ts';
import {
  type KeyedRequest,
  useWriteKey,
  type WriteKey,
  type WriteRequest,
} from '../../base/api/write-key.ts';
import { m } from '../../base/locale/i18n.ts';
import type { TiktokConsent } from '../../base/providers/tiktok/consent.ts';
import { useReauthenticate } from '../../records/auth/reauthenticate.ts';
import { type ApprovalRequest, denyCode, refreshApproval } from './queries.ts';

export interface PostScope {
  readonly workspaceId: string;
  readonly postId: string;
}

export interface Job {
  send(key: WriteKey): Promise<unknown>;
  done?(): void;
}

export function jobOf<R extends WriteRequest>(
  request: R,
  call: (keyed: KeyedRequest<R>) => Promise<unknown>,
): Job {
  return { send: (key) => key.send(request, call) };
}

export function useApprovalCall({ workspaceId, postId }: PostScope) {
  const queryClient = useQueryClient();
  const key = useWriteKey('create');
  return useMutation({
    mutationFn: (job: Job) => job.send(key),
    onSuccess: () => key.done(),
    onError: (error) => key.failed(error),
    onSettled: async (_, error, job) => {
      await refreshApproval(queryClient, workspaceId, postId);
      if (error === null) job.done?.();
    },
  });
}

export type Decision = 'approve' | 'reject' | 'request_changes';

export type DecisionConsent = Readonly<Record<string, TiktokConsent>>;

interface DecisionBody {
  readonly decision: Decision;
  readonly consent?: DecisionConsent;
}

// Only an approve carries the TikTok choices, and only when the request holds a TikTok destination (ADR-0087).
export function decisionBody(decision: Decision, consent: DecisionConsent): DecisionBody {
  return decision === 'approve' && Object.keys(consent).length > 0
    ? { decision, consent }
    : { decision };
}

// The decision closes the request and unmounts its buttons, so the callback goes with the job, not with mutate().
export function useDecide(
  scope: PostScope,
  requestId: string,
  onDecided: (decision: Decision, request: ApprovalRequest) => void,
) {
  const client = useApiClient();
  const action = useApprovalCall(scope);
  const reauth = useReauthenticate();
  const [waiting, setWaiting] = useState<DecisionBody | null>(null);
  const job = (body: DecisionBody): Job => {
    let answer: ApprovalRequest | null = null;
    const path = { workspaceId: scope.workspaceId, requestId };
    return {
      ...jobOf({ path, body: { ...body } }, async (keyed) => {
        answer = (await approvalsDecide({ client, ...keyed })).data;
      }),
      done: () => {
        if (answer !== null) onDecided(body.decision, answer);
      },
    };
  };
  // A double click lands before the pending state renders, and its second answer would announce the decision again.
  const sending = useRef<Decision | null>(null);
  const decide = (body: DecisionBody) => {
    if (sending.current === body.decision) return;
    sending.current = body.decision;
    action.mutate(job(body), {
      onSettled: () => {
        sending.current = null;
      },
      onError: (error) => {
        if (denyCode(error) === 'reauth_required') setWaiting(body);
      },
    });
  };
  const confirm = (password: string) => {
    if (waiting === null) return;
    reauth.mutate(password, {
      onSuccess: () => {
        setWaiting(null);
        reauth.reset();
        action.mutate(job(waiting));
      },
    });
  };
  const close = () => {
    setWaiting(null);
    reauth.reset();
  };
  const dialog =
    waiting === null
      ? null
      : {
          pending: reauth.isPending,
          error: reauth.error === null ? null : m.approval_reauth_failed(),
          confirm,
          close,
        };
  return { decide, action, dialog };
}

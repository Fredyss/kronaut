import { approvalsDecide } from '@kronaut/sdk';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { useApiClient } from '../../base/api/client.ts';
import { idempotency, type Keyed, keyFor } from '../../base/api/idempotency.ts';
import { m } from '../../base/locale/i18n.ts';
import type { TiktokConsent } from '../../base/providers/tiktok/consent.ts';
import { useReauthenticate } from '../../records/auth/reauthenticate.ts';
import { denyCode, refreshApproval } from './queries.ts';

export interface PostScope {
  readonly workspaceId: string;
  readonly postId: string;
}

type Headers = ReturnType<typeof idempotency>;

export interface Job {
  readonly fingerprint: string;
  call(headers: Headers): Promise<unknown>;
}

export function useApprovalCall({ workspaceId, postId }: PostScope) {
  const queryClient = useQueryClient();
  const keyed = useRef<Keyed | null>(null);
  return useMutation({
    mutationFn: (job: Job) => {
      keyed.current = keyFor(keyed.current, job.fingerprint);
      return job.call(idempotency(keyed.current));
    },
    onSuccess: () => {
      keyed.current = null;
    },
    onSettled: () => refreshApproval(queryClient, workspaceId, postId),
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

export function useDecide(scope: PostScope, requestId: string) {
  const client = useApiClient();
  const action = useApprovalCall(scope);
  const reauth = useReauthenticate();
  const [waiting, setWaiting] = useState<DecisionBody | null>(null);
  const job = (body: DecisionBody): Job => ({
    fingerprint: JSON.stringify({ requestId, ...body }),
    call: (headers) =>
      approvalsDecide({
        client,
        path: { workspaceId: scope.workspaceId, requestId },
        body: { ...body },
        headers,
      }),
  });
  const decide = (body: DecisionBody) => {
    action.mutate(job(body), {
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

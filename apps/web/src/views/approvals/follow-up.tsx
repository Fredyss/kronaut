import { postsRequestApproval, postsSchedule } from '@kronaut/sdk';
import { Button } from '@kronaut/ui';
import { useState } from 'react';
import { useApiClient } from '../../base/api/client.ts';

import { m } from '../../base/locale/i18n.ts';
import { approvalBody } from '../../composer/compose/submit/approval-body.ts';
import type { ScheduleWhen } from '../../composer/compose/submit/compose-input.ts';
import { m as postText } from '../../i18n/post.ts';
import { DuplicateConfirm } from '../../records/posts/duplicate-confirm.tsx';
import { postRefusal } from '../../records/posts/refusal.ts';
import { jobOf, type PostScope, useApprovalCall } from './actions.ts';
import { approvalErrorMessage } from './messages.ts';
import { WhenForm } from './when-form.tsx';

interface FollowUpProps {
  readonly scope: PostScope;
  readonly version: number;
}

function messageOf(error: unknown): string | null {
  return error === null ? null : approvalErrorMessage(error, m.approval_error_waiting);
}

export function RequestApproval({ scope, version, again }: FollowUpProps & { again: boolean }) {
  const client = useApiClient();
  const action = useApprovalCall(scope);
  const [open, setOpen] = useState(false);
  const label = again ? postText.approval_request_again() : m.compose_request_approval();
  if (!open) {
    return (
      <div>
        <Button size="sm" variant="outline" onClick={() => setOpen(true)}>
          {label}
        </Button>
      </div>
    );
  }
  const submit = (when: ScheduleWhen, note: string) => {
    const body = approvalBody(version, when, note);
    action.mutate(
      jobOf({ path: scope, body }, (keyed) => postsRequestApproval({ client, ...keyed })),
    );
  };
  return (
    <WhenForm
      request
      pending={action.isPending}
      error={messageOf(action.error)}
      onSubmit={submit}
      onCancel={() => setOpen(false)}
    />
  );
}

interface ApprovedSlot {
  readonly local: string;
  readonly tz: string;
}

function useSchedule({ scope, version }: FollowUpProps, done?: () => void) {
  const client = useApiClient();
  const action = useApprovalCall(scope);
  const [asked, setAsked] = useState<ScheduleWhen | null>(null);
  const send = (when: ScheduleWhen, acknowledged: object) => {
    const body = { expectedVersion: version, ...when, ...acknowledged };
    const job = jobOf({ path: scope, body }, (keyed) => postsSchedule({ client, ...keyed }));
    action.mutate({ ...job, ...(done === undefined ? {} : { done }) });
  };
  const run = (when: ScheduleWhen) => {
    setAsked(when);
    send(when, {});
  };
  const refusal = postRefusal(action.error);
  const risk =
    refusal === 'duplicate_risk' && asked !== null
      ? { onConfirm: () => send(asked, { acknowledgeDuplicate: true }), onClose: action.reset }
      : null;
  const changed = refusal === 'approval_required';
  return { pending: action.isPending, error: messageOf(action.error), run, changed, risk };
}

export function useScheduleApproved(target: FollowUpProps, slot: ApprovedSlot, done?: () => void) {
  const { run, ...state } = useSchedule(target, done);
  const schedule = () => run({ mode: 'instant', scheduleLocal: slot.local, scheduleTz: slot.tz });
  return { ...state, schedule };
}

function Changed({ scope, version }: FollowUpProps) {
  return (
    <div className="flex flex-col gap-2">
      <p role="alert" className="text-destructive text-sm">
        {postText.approval_changed_after()}
      </p>
      <RequestApproval scope={scope} version={version} again />
    </div>
  );
}

export function ScheduleApproved({ scope, version, slot }: FollowUpProps & { slot: ApprovedSlot }) {
  const target = { scope, version };
  const { pending, error, schedule, changed, risk } = useScheduleApproved(target, slot);
  if (changed) return <Changed {...target} />;
  if (risk !== null) return <DuplicateConfirm pending={pending} {...risk} />;
  return (
    <div className="flex flex-col gap-2">
      <div>
        <Button size="sm" disabled={pending} onClick={schedule}>
          {m.approval_schedule_approved()}
        </Button>
      </div>
      {error === null ? null : (
        <p role="alert" className="text-destructive text-sm">
          {error}
        </p>
      )}
    </div>
  );
}

export function ScheduleUnbound({ scope, version }: FollowUpProps) {
  const { pending, error, run, changed, risk } = useSchedule({ scope, version });
  const [open, setOpen] = useState(false);
  if (changed) return <Changed scope={scope} version={version} />;
  if (risk !== null) return <DuplicateConfirm pending={pending} {...risk} />;
  if (!open) {
    return (
      <div>
        <Button size="sm" onClick={() => setOpen(true)}>
          {m.compose_schedule()}
        </Button>
      </div>
    );
  }
  return (
    <WhenForm
      request={false}
      pending={pending}
      error={error}
      onSubmit={run}
      onCancel={() => setOpen(false)}
    />
  );
}

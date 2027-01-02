import type { ReactNode } from 'react';
import { useFormat } from '../../base/locale/format.ts';
import { m } from '../../base/locale/i18n.ts';
import type { StandingApproval } from './queries.ts';
import { RevokeStandingButton } from './revoke-button.tsx';

interface StandingApprovalRowProps {
  readonly workspaceId: string;
  readonly approval: StandingApproval;
  readonly title: string;
  readonly confirm?: ReactNode;
}

export function StandingApprovalRow({
  workspaceId,
  approval,
  title,
  confirm,
}: StandingApprovalRowProps) {
  const when = useFormat(null);
  return (
    <div className="flex flex-wrap items-center gap-3 text-sm">
      <div className="flex min-w-0 flex-1 basis-64 flex-col gap-1">
        <span className="wrap-break-word font-medium">{title}</span>
        <span className="flex flex-wrap gap-x-3 text-muted-foreground">
          {approval.paused ? <span>{m.standing_row_paused()}</span> : null}
          <span>{m.standing_row_until({ date: when(approval.windowEnd) })}</span>
          <span>{m.standing_row_cap({ count: approval.dailyCap })}</span>
          <span>{m.standing_row_used({ count: approval.used })}</span>
        </span>
      </div>
      {confirm}
      <RevokeStandingButton
        workspaceId={workspaceId}
        standingApprovalId={approval.id}
        label={m.standing_revoke_short()}
      />
    </div>
  );
}

import { Temporal } from 'temporal-polyfill';
import { m as integrationsText } from '../../../i18n/integrations.ts';
import type { Channel } from '../../../records/channels/queries.ts';
import type { StandingApproval } from '../../../records/standing-approvals/queries.ts';
import { StandingApprovalRow } from '../../../records/standing-approvals/standing-row.tsx';
import { ConfirmButton } from '../paused/confirm-button.tsx';

interface KeyStandingApprovalsProps {
  readonly workspaceId: string;
  readonly grantId: string;
  readonly approvals: readonly StandingApproval[];
  readonly channels: readonly Channel[];
}

interface WaitingProps {
  readonly workspaceId: string;
  readonly approval: StandingApproval;
  readonly title: string;
}

function Waiting({ workspaceId, approval, title }: WaitingProps) {
  const over = Temporal.Instant.compare(approval.windowEnd, Temporal.Now.instant()) <= 0;
  if (!approval.paused || approval.agent.ended || over) return null;
  if (approval.agent.paused) {
    return (
      <span className="text-muted-foreground">
        {integrationsText.integrations_paused_agent_first()}
      </span>
    );
  }
  return (
    <ConfirmButton
      workspaceId={workspaceId}
      item={{ kind: 'standing', id: approval.id }}
      name={title}
    />
  );
}

export function KeyStandingApprovals({
  workspaceId,
  grantId,
  approvals,
  channels,
}: KeyStandingApprovalsProps) {
  const names = new Map(channels.map((channel) => [channel.id, channel.displayName]));
  const rows = approvals.flatMap((approval) => {
    const title = names.get(approval.channelId);
    return approval.grantId === grantId && title !== undefined ? [{ approval, title }] : [];
  });
  if (rows.length === 0) return null;
  return (
    <div className="flex basis-full flex-col gap-2">
      {rows.map(({ approval, title }) => (
        <StandingApprovalRow
          key={approval.id}
          workspaceId={workspaceId}
          approval={approval}
          title={title}
          confirm={<Waiting workspaceId={workspaceId} approval={approval} title={title} />}
        />
      ))}
    </div>
  );
}

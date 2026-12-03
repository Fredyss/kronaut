import type { Channel } from '../../../records/channels/queries.ts';
import type { StandingApproval } from '../../../records/standing-approvals/queries.ts';
import { StandingApprovalRow } from '../../../records/standing-approvals/standing-row.tsx';
import type { ApiKey } from '../queries.ts';

interface KeyStandingApprovalsProps {
  readonly workspaceId: string;
  readonly apiKey: ApiKey;
  readonly approvals: readonly StandingApproval[];
  readonly channels: readonly Channel[];
}

export function KeyStandingApprovals({
  workspaceId,
  apiKey,
  approvals,
  channels,
}: KeyStandingApprovalsProps) {
  const names = new Map(channels.map((channel) => [channel.id, channel.displayName]));
  const rows = approvals.flatMap((approval) => {
    const title = names.get(approval.channelId);
    return approval.grantId === apiKey.id && title !== undefined ? [{ approval, title }] : [];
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
        />
      ))}
    </div>
  );
}

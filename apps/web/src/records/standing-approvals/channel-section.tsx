import { useQuery } from '@tanstack/react-query';
import { useApiClient } from '../../base/api/client.ts';
import { m } from '../../base/locale/i18n.ts';
import { standingApprovalsQuery } from './queries.ts';
import { StandingApprovalRow } from './standing-row.tsx';

interface ChannelStandingApprovalsProps {
  readonly workspaceId: string;
  readonly channelId: string;
}

export function ChannelStandingApprovals({
  workspaceId,
  channelId,
}: ChannelStandingApprovalsProps) {
  const client = useApiClient();
  const list = useQuery(standingApprovalsQuery(client, workspaceId)).data;
  const own = list?.filter((approval) => approval.channelId === channelId) ?? [];
  if (own.length === 0) return null;
  return (
    <div className="flex basis-full flex-col gap-2">
      {own.map((approval) => (
        <StandingApprovalRow
          key={approval.id}
          workspaceId={workspaceId}
          approval={approval}
          title={m.standing_row_title()}
        />
      ))}
    </div>
  );
}

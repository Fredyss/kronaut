import { useQuery } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { useApiClient } from '../../base/api/client.ts';
import { m } from '../../base/locale/i18n.ts';
import type { Covered } from './covered.ts';
import { standingApprovalsQuery } from './queries.ts';
import { RevokeStandingButton } from './revoke-button.tsx';

interface StandingNoticeProps {
  readonly workspaceId: string;
  readonly covered: readonly Covered[];
  channelName(accountId: string): string;
  readonly onRevoked?: (() => void) | undefined;
}

export function StandingNotice(props: StandingNoticeProps): ReactNode {
  return props.covered.length === 0 ? null : <LiveNotice {...props} />;
}

function LiveNotice({ workspaceId, covered, channelName, onRevoked }: StandingNoticeProps) {
  const client = useApiClient();
  const list = useQuery(standingApprovalsQuery(client, workspaceId));
  const live = new Set(list.data?.map((standing) => standing.id));
  const shown = covered.filter((entry) => live.has(entry.standingApprovalId));
  if (shown.length === 0) return null;
  return (
    <div className="flex flex-col items-start gap-2 text-sm">
      <p className="text-muted-foreground">{m.standing_notice()}</p>
      {shown.map(({ standingApprovalId, accountId }) => (
        <RevokeStandingButton
          key={standingApprovalId}
          workspaceId={workspaceId}
          standingApprovalId={standingApprovalId}
          label={
            shown.length > 1
              ? m.standing_revoke_named({ channel: channelName(accountId) })
              : undefined
          }
          onRevoked={onRevoked}
        />
      ))}
    </div>
  );
}

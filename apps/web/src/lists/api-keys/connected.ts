import {
  type AgentAuthConnectedListResponse,
  agentAuthConnectedList,
  agentAuthConnectedRevoke,
  type Client,
} from '@kronaut/sdk';
import { toast } from '@kronaut/ui';
import { queryOptions } from '@tanstack/react-query';
import { useKeyedWrite } from '../../base/api/keyed-write.ts';
import { m as integrationsText } from '../../i18n/integrations.ts';
import { restorePauseKey } from '../../records/restore-pause/queries.ts';
import { standingApprovalsKey } from '../../records/standing-approvals/queries.ts';

export type ConnectedAgent = AgentAuthConnectedListResponse['items'][number];

export function connectedKey(workspaceId: string) {
  return ['connected-agents', workspaceId] as const;
}

export function connectedAgentsQuery(client: Client, workspaceId: string) {
  return queryOptions({
    queryKey: connectedKey(workspaceId),
    queryFn: async () =>
      (await agentAuthConnectedList({ client, path: { workspaceId } })).data.items,
  });
}

export function useRevokeAgent(workspaceId: string, grantId: string) {
  return useKeyedWrite(
    {
      kind: 'delete',
      request: () => ({ path: { workspaceId, grantId } }),
      route: (client, keyed) => agentAuthConnectedRevoke({ client, ...keyed }),
    },
    {
      refresh: () => [
        connectedKey(workspaceId),
        standingApprovalsKey(workspaceId),
        restorePauseKey(workspaceId),
      ],
      done: () => toast(integrationsText.integrations_connected_revoked()),
      report: 'toast',
    },
  );
}

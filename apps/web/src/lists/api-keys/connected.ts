import {
  type AgentAuthConnectedListResponse,
  agentAuthConnectedList,
  agentAuthConnectedRevoke,
  type Client,
} from '@kronaut/sdk';
import { toast } from '@kronaut/ui';
import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query';
import { useApiClient } from '../../base/api/client.ts';
import { errorCode, isUnauthenticated } from '../../base/api/errors.ts';
import { useWriteKey } from '../../base/api/write-key.ts';
import { apiErrorMessage } from '../../base/locale/api-errors.ts';
import { m as integrationsText } from '../../i18n/integrations.ts';

export type ConnectedAgent = AgentAuthConnectedListResponse['items'][number];

function connectedKey(workspaceId: string) {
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
  const client = useApiClient();
  const queryClient = useQueryClient();
  const key = useWriteKey('delete');
  return useMutation({
    mutationFn: async () => {
      const path = { workspaceId, grantId };
      await key.send({ path }, (keyed) => agentAuthConnectedRevoke({ client, ...keyed }));
    },
    onSuccess: () => {
      key.done();
      toast(integrationsText.integrations_connected_revoked());
    },
    onError: (error) => {
      key.failed(error);
      if (!isUnauthenticated(error)) toast(apiErrorMessage(errorCode(error)), 'destructive');
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: connectedKey(workspaceId) }),
  });
}

import { grantsCreate, grantsRevoke } from '@kronaut/sdk';
import { toast } from '@kronaut/ui';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useApiClient } from '../../base/api/client.ts';
import { useKeyedWrite } from '../../base/api/keyed-write.ts';
import { m as integrationsText } from '../../i18n/integrations.ts';
import { restorePauseKey } from '../../records/restore-pause/queries.ts';
import { standingApprovalsKey } from '../../records/standing-approvals/queries.ts';
import type { CreateBody } from './draft.ts';
import { apiKeysKey } from './queries.ts';

function useInvalidate(workspaceId: string) {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: apiKeysKey(workspaceId) });
}

export function useCreateApiKey(workspaceId: string, onCreated: (token: string) => void) {
  const client = useApiClient();
  const settled = useInvalidate(workspaceId);
  return useMutation({
    mutationFn: async (body: CreateBody) =>
      (await grantsCreate({ client, path: { workspaceId }, body })).data.token,
    onSuccess: (token) => {
      toast(integrationsText.integrations_api_keys_created());
      onCreated(token);
    },
    onSettled: settled,
  });
}

export function useRevokeApiKey(workspaceId: string, grantId: string) {
  return useKeyedWrite(
    {
      kind: 'delete',
      request: () => ({ path: { workspaceId, grantId } }),
      route: (client, keyed) => grantsRevoke({ client, ...keyed }),
    },
    {
      refresh: () => [
        apiKeysKey(workspaceId),
        standingApprovalsKey(workspaceId),
        restorePauseKey(workspaceId),
      ],
      done: () => toast(integrationsText.integrations_api_keys_revoked()),
      report: 'toast',
    },
  );
}

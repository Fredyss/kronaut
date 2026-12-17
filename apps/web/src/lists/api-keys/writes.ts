import { grantsCreate, grantsRevoke } from '@kronaut/sdk';
import { toast } from '@kronaut/ui';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useApiClient } from '../../base/api/client.ts';
import { errorCode, isUnauthenticated } from '../../base/api/errors.ts';
import { useWriteKey } from '../../base/api/write-key.ts';
import { apiErrorMessage } from '../../base/locale/api-errors.ts';
import { m as integrationsText } from '../../i18n/integrations.ts';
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
  const client = useApiClient();
  const settled = useInvalidate(workspaceId);
  const key = useWriteKey('delete');
  return useMutation({
    mutationFn: async () => {
      const path = { workspaceId, grantId };
      await key.send({ path }, (keyed) => grantsRevoke({ client, ...keyed }));
    },
    onSuccess: () => {
      key.done();
      toast(integrationsText.integrations_api_keys_revoked());
    },
    onError: (error) => {
      key.failed(error);
      if (!isUnauthenticated(error)) toast(apiErrorMessage(errorCode(error)), 'destructive');
    },
    onSettled: settled,
  });
}

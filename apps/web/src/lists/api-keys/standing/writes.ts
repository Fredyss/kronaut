import { type StandingApprovalsGrantData, standingApprovalsGrant } from '@kronaut/sdk';
import { toast } from '@kronaut/ui';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useApiClient } from '../../../base/api/client.ts';
import { detailCodes, errorCode, errorStatus } from '../../../base/api/errors.ts';
import { useWriteKey } from '../../../base/api/write-key.ts';
import { apiErrorMessage } from '../../../base/locale/api-errors.ts';
import { m as integrationsText } from '../../../i18n/integrations.ts';
import { standingApprovalsKey } from '../../../records/standing-approvals/queries.ts';

type GrantBody = StandingApprovalsGrantData['body'];

export function useGrantStanding(workspaceId: string, onGranted: () => void) {
  const client = useApiClient();
  const queryClient = useQueryClient();
  const key = useWriteKey('create');
  return useMutation({
    mutationFn: async (body: GrantBody) => {
      const path = { workspaceId };
      await key.send({ path, body }, (keyed) => standingApprovalsGrant({ client, ...keyed }));
    },
    onSuccess: () => {
      key.done();
      toast(integrationsText.integrations_standing_granted());
      onGranted();
    },
    onError: (error) => key.failed(error),
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: standingApprovalsKey(workspaceId) });
    },
  });
}

export function grantErrorMessage(error: unknown): string {
  if (errorCode(error) === 'conflict') return integrationsText.integrations_standing_duplicate();
  if (errorStatus(error) === 422 && detailCodes(error).includes('policy_needs_more_approvals')) {
    return integrationsText.integrations_standing_policy();
  }
  return apiErrorMessage(errorCode(error));
}

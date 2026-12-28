import { standingApprovalsRevoke } from '@kronaut/sdk';
import { toast } from '@kronaut/ui';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useApiClient } from '../../base/api/client.ts';
import { errorCode, errorStatus } from '../../base/api/errors.ts';
import { useWriteKeys } from '../../base/api/write-key.ts';
import { apiErrorMessage } from '../../base/locale/api-errors.ts';
import { m } from '../../base/locale/i18n.ts';
import { standingApprovalsKey } from './queries.ts';

export function useRevokeStanding(workspaceId: string) {
  const client = useApiClient();
  const queryClient = useQueryClient();
  const keyFor = useWriteKeys('delete');
  return useMutation({
    mutationFn: async (standingApprovalId: string) => {
      const path = { workspaceId, standingApprovalId };
      await keyFor(standingApprovalId).send({ path }, (keyed) =>
        standingApprovalsRevoke({ client, ...keyed }),
      );
    },
    onSuccess: (_data, standingApprovalId) => {
      keyFor(standingApprovalId).done();
      toast(m.standing_revoked());
    },
    onError: (error, standingApprovalId) => {
      keyFor(standingApprovalId).failed(error);
      if (errorStatus(error) !== 401) toast(apiErrorMessage(errorCode(error)), 'destructive');
    },
    // Not returned: the refetch removes the row, and an unmounted row loses mutate's callbacks.
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: standingApprovalsKey(workspaceId) });
      void queryClient.invalidateQueries({ queryKey: ['posts', workspaceId] });
      void queryClient.invalidateQueries({ queryKey: ['needs-action', workspaceId] });
      void queryClient.invalidateQueries({ queryKey: ['restore-pause', workspaceId] });
    },
  });
}

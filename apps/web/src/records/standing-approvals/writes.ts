import { standingApprovalsRevoke } from '@kronaut/sdk';
import { toast } from '@kronaut/ui';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useApiClient } from '../../base/api/client.ts';
import { errorCode, errorStatus } from '../../base/api/errors.ts';
import { idempotency, keyFor } from '../../base/api/idempotency.ts';
import { apiErrorMessage, m } from '../../base/locale/i18n.ts';
import { standingApprovalsKey } from './queries.ts';

export function useRevokeStanding(workspaceId: string) {
  const client = useApiClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (standingApprovalId: string) => {
      await standingApprovalsRevoke({
        client,
        path: { workspaceId, standingApprovalId },
        headers: idempotency(keyFor(null, standingApprovalId)),
      });
    },
    onSuccess: () => toast(m.standing_revoked()),
    onError: (error) => {
      if (errorStatus(error) !== 401) toast(apiErrorMessage(errorCode(error)), 'destructive');
    },
    // Not returned: the refetch removes the row, and an unmounted row loses mutate's callbacks.
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: standingApprovalsKey(workspaceId) });
      void queryClient.invalidateQueries({ queryKey: ['posts', workspaceId] });
      void queryClient.invalidateQueries({ queryKey: ['needs-action', workspaceId] });
    },
  });
}

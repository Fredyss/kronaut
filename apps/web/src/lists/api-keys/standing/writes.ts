import { type StandingApprovalsGrantData, standingApprovalsGrant } from '@kronaut/sdk';
import { toast } from '@kronaut/ui';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRef } from 'react';
import { useApiClient } from '../../../base/api/client.ts';
import { detailCodes, errorCode, errorStatus } from '../../../base/api/errors.ts';
import { idempotency, type Keyed, keyFor } from '../../../base/api/idempotency.ts';
import { apiErrorMessage } from '../../../base/locale/i18n.ts';
import { m as integrationsText } from '../../../i18n/integrations.ts';
import { standingApprovalsKey } from '../../../records/standing-approvals/queries.ts';

type GrantBody = StandingApprovalsGrantData['body'];

export function useGrantStanding(workspaceId: string, onGranted: () => void) {
  const client = useApiClient();
  const queryClient = useQueryClient();
  const keyed = useRef<Keyed | null>(null);
  return useMutation({
    mutationFn: async (body: GrantBody) => {
      keyed.current = keyFor(keyed.current, JSON.stringify(body));
      const headers = idempotency(keyed.current);
      await standingApprovalsGrant({ client, path: { workspaceId }, body, headers });
    },
    onSuccess: () => {
      keyed.current = null;
      void queryClient.invalidateQueries({ queryKey: standingApprovalsKey(workspaceId) });
      toast(integrationsText.integrations_standing_granted());
      onGranted();
    },
  });
}

export function needsReauth(error: unknown): boolean {
  return errorCode(error) === 'forbidden' && detailCodes(error).includes('reauth_required');
}

export function grantErrorMessage(error: unknown): string {
  if (errorStatus(error) === 409) return integrationsText.integrations_standing_duplicate();
  if (errorStatus(error) === 422 && detailCodes(error).includes('policy_needs_more_approvals')) {
    return integrationsText.integrations_standing_policy();
  }
  return apiErrorMessage(errorCode(error));
}

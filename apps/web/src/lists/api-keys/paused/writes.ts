import { agentAuthConnectedConfirm, grantsConfirm, standingApprovalsConfirm } from '@kronaut/sdk';
import { toast } from '@kronaut/ui';
import { useKeyedWrite } from '../../../base/api/keyed-write.ts';
import { m as integrationsText } from '../../../i18n/integrations.ts';
import { restorePauseKey } from '../../../records/restore-pause/queries.ts';
import { standingApprovalsKey } from '../../../records/standing-approvals/queries.ts';
import { connectedKey } from '../connected.ts';
import { apiKeysKey } from '../queries.ts';

export interface PausedItem {
  readonly kind: 'key' | 'agent' | 'standing';
  readonly id: string;
}

export function useConfirmPaused(workspaceId: string, { kind, id }: PausedItem) {
  return useKeyedWrite(
    {
      kind: 'replace',
      request: () => ({ path: { workspaceId, id } }),
      route: (client, { path, ...keyed }) => {
        const at = { client, ...keyed };
        if (kind === 'standing') {
          return standingApprovalsConfirm({ ...at, path: { workspaceId, standingApprovalId: id } });
        }
        const grant = { workspaceId: path.workspaceId, grantId: id };
        return kind === 'key'
          ? grantsConfirm({ ...at, path: grant })
          : agentAuthConnectedConfirm({ ...at, path: grant });
      },
    },
    {
      refresh: () => [
        apiKeysKey(workspaceId),
        connectedKey(workspaceId),
        standingApprovalsKey(workspaceId),
        restorePauseKey(workspaceId),
      ],
      done: () => toast(integrationsText.integrations_paused_confirmed()),
      report: 'inline',
      says: {
        details: {
          not_approver: () => integrationsText.integrations_paused_not_approver(),
          self_approval: () => integrationsText.integrations_paused_self_approval(),
          agent_paused: () => integrationsText.integrations_paused_agent_first(),
          policy_needs_more_approvals: () => integrationsText.integrations_paused_more_approvals(),
          cannot_schedule: () => integrationsText.integrations_paused_needs_consent(),
          granter: () => integrationsText.integrations_paused_granter(),
          ended: () => integrationsText.integrations_paused_ended(),
        },
      },
    },
  );
}

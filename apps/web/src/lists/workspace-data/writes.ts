import { workspaceExportsCreate, workspaceExportsDelete } from '@kronaut/sdk';
import { toast } from '@kronaut/ui';
import { useKeyedWrite } from '../../base/api/keyed-write.ts';
import { m as settingsText } from '../../i18n/settings.ts';
import { workspaceExportsKey } from './exports.ts';

export function useMakeExport(workspaceId: string) {
  return useKeyedWrite(
    {
      kind: 'repeatable-create',
      request: () => ({ path: { workspaceId } }),
      route: (client, keyed) => workspaceExportsCreate({ client, ...keyed }),
    },
    {
      refresh: () => [workspaceExportsKey(workspaceId)],
      done: () => toast(settingsText.settings_workspace_data_started()),
      report: 'inline',
      says: {
        codes: {
          conflict: () => settingsText.settings_workspace_data_conflict(),
          rate_limited: () => settingsText.settings_workspace_data_too_many(),
        },
      },
    },
  );
}

export function useDeleteExport(workspaceId: string) {
  return useKeyedWrite(
    {
      kind: 'delete',
      request: (exportId: string) => ({ path: { workspaceId, exportId } }),
      route: (client, keyed) => workspaceExportsDelete({ client, ...keyed }),
      target: (exportId) => exportId,
    },
    {
      refresh: () => [workspaceExportsKey(workspaceId)],
      done: () => toast(settingsText.settings_workspace_data_deleted()),
      report: 'toast',
    },
  );
}

import { toast } from '@kronaut/ui';
import { useQueryClient } from '@tanstack/react-query';
import { useApiClient } from '../../base/api/client.ts';
import { m } from '../../base/locale/i18n.ts';
import { m as settingsText } from '../../i18n/settings.ts';
import { workspaceExportsQuery } from './exports.ts';

const FILE_ROUTE = '/v1/workspaces/{workspaceId}/exports/{exportId}/file';

function follow(url: string): void {
  const link = document.createElement('a');
  link.href = url;
  link.download = '';
  document.body.append(link);
  link.click();
  link.remove();
}

// The browser would save a refusal as if it were the file, so the list is asked first.
export function useDownload(workspaceId: string): (exportId: string) => Promise<void> {
  const client = useApiClient();
  const queryClient = useQueryClient();
  return async (exportId) => {
    try {
      const query = { ...workspaceExportsQuery(client, workspaceId), staleTime: 0 };
      const items = await queryClient.fetchQuery(query);
      if (items.some(({ id, state }) => id === exportId && state === 'ready')) {
        follow(client.buildUrl({ url: FILE_ROUTE, path: { workspaceId, exportId } }));
      } else {
        toast(settingsText.settings_workspace_data_gone(), 'destructive');
      }
    } catch {
      toast(m.error_generic(), 'destructive');
    }
  };
}

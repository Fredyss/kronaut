import { type Client, type WorkspaceExportsListResponse, workspaceExportsList } from '@kronaut/sdk';
import { queryOptions } from '@tanstack/react-query';

export type WorkspaceExport = WorkspaceExportsListResponse['items'][number];

const OPEN_POLL_MS = 5_000;

export function workspaceExportsKey(workspaceId: string) {
  return ['workspace-exports', workspaceId] as const;
}

export function isBeingMade({ state }: WorkspaceExport): boolean {
  return state === 'queued' || state === 'running';
}

export function workspaceExportsQuery(client: Client, workspaceId: string) {
  return queryOptions({
    queryKey: workspaceExportsKey(workspaceId),
    queryFn: async () => (await workspaceExportsList({ client, path: { workspaceId } })).data.items,
    refetchInterval: (query) => (query.state.data?.some(isBeingMade) ? OPEN_POLL_MS : false),
  });
}

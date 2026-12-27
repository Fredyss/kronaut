import { type Client, grantsPaused } from '@kronaut/sdk';
import { queryOptions } from '@tanstack/react-query';

export function restorePauseKey(workspaceId: string) {
  return ['restore-pause', workspaceId] as const;
}

export function restorePauseQuery(client: Client, workspaceId: string) {
  return queryOptions({
    queryKey: restorePauseKey(workspaceId),
    queryFn: async () => (await grantsPaused({ client, path: { workspaceId } })).data,
    staleTime: 60_000,
  });
}

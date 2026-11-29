import { type Client, type SystemProviderAppsResponse, systemProviderApps } from '@kronaut/sdk';
import { queryOptions } from '@tanstack/react-query';

export type ProviderAppState = SystemProviderAppsResponse['providers'][number];

export function providerAppsQuery(client: Client, workspaceId: string) {
  return queryOptions({
    queryKey: ['system-provider-apps', workspaceId] as const,
    queryFn: async () => (await systemProviderApps({ client, path: { workspaceId } })).data,
    staleTime: 30_000,
  });
}

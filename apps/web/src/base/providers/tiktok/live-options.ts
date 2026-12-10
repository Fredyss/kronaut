import { type Client, channelsLiveOptions } from '@kronaut/sdk';
import { queryOptions } from '@tanstack/react-query';

// TikTok asks for creator_info when the post screen opens, so every panel reads it afresh (ADR-0087).
export function liveOptionsQuery(client: Client, workspaceId: string, channelId: string) {
  return queryOptions({
    queryKey: ['live-options', workspaceId, channelId] as const,
    queryFn: async () =>
      (await channelsLiveOptions({ client, path: { workspaceId, channelId } })).data,
    staleTime: 0,
    gcTime: 0,
    refetchOnMount: 'always',
    refetchOnWindowFocus: false,
    retry: false,
  });
}

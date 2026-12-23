import { type AssistantGetResponse, assistantGet, type Client } from '@kronaut/sdk';
import { queryOptions } from '@tanstack/react-query';

export type AssistantStatus = AssistantGetResponse;

export function assistantKey(workspaceId: string) {
  return ['assistant', workspaceId] as const;
}

export function assistantQuery(client: Client, workspaceId: string) {
  return queryOptions({
    queryKey: assistantKey(workspaceId),
    queryFn: async () => (await assistantGet({ client, path: { workspaceId } })).data,
  });
}

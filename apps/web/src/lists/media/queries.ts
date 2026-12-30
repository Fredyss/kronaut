import {
  type Client,
  type MediaUsageResponse,
  mediaClearAi,
  mediaDelete,
  mediaUpdate,
  mediaUsage,
} from '@kronaut/sdk';
import { queryOptions } from '@tanstack/react-query';
import type { WriteKey } from '../../base/api/write-key.ts';
import { libraryKey } from '../../records/media/library.ts';

export type UsagePost = MediaUsageResponse['items'][number];

export function usageQuery(client: Client, workspaceId: string, mediaId: string) {
  return queryOptions({
    queryKey: [...libraryKey(workspaceId), 'usage', mediaId],
    queryFn: async () => (await mediaUsage({ client, path: { workspaceId, mediaId } })).data.items,
  });
}

export interface AssetRef {
  readonly client: Client;
  readonly workspaceId: string;
  readonly mediaId: string;
}

export async function saveAltText(ref: AssetRef, key: WriteKey, altText: string) {
  const { client, workspaceId, mediaId } = ref;
  const request = { path: { workspaceId, mediaId }, body: { altText } };
  return (await key.send(request, (keyed) => mediaUpdate({ client, ...keyed }))).data;
}

export async function clearAiLabel({ client, workspaceId, mediaId }: AssetRef, key: WriteKey) {
  const request = { path: { workspaceId, mediaId } };
  return (await key.send(request, (keyed) => mediaClearAi({ client, ...keyed }))).data;
}

export async function deleteAsset({ client, workspaceId, mediaId }: AssetRef, key: WriteKey) {
  const request = { path: { workspaceId, mediaId } };
  await key.send(request, (keyed) => mediaDelete({ client, ...keyed }));
}

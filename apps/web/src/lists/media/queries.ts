import {
  type Client,
  type MediaListResponse,
  type MediaUsageResponse,
  mediaClearAi,
  mediaDelete,
  mediaGet,
  mediaList,
  mediaUpdate,
  mediaUsage,
} from '@kronaut/sdk';
import { queryOptions } from '@tanstack/react-query';
import { cursorPagesQuery } from '../../base/api/cursor-pages.ts';
import type { WriteKey } from '../../base/api/write-key.ts';

export type LibraryAsset = MediaListResponse['items'][number];
export type LibraryKind = 'image' | 'video';
export type UsagePost = MediaUsageResponse['items'][number];

export function libraryKey(workspaceId: string) {
  return ['media', workspaceId] as const;
}

export function libraryQuery(client: Client, workspaceId: string, kind: LibraryKind | null) {
  return cursorPagesQuery(
    [...libraryKey(workspaceId), 'list', kind ?? 'all'],
    async (cursor) =>
      (
        await mediaList({
          client,
          path: { workspaceId },
          query: { ...(kind === null ? {} : { kind }), ...cursor },
        })
      ).data,
  );
}

export function assetQuery(client: Client, workspaceId: string, mediaId: string) {
  return queryOptions({
    queryKey: [...libraryKey(workspaceId), 'asset', mediaId],
    queryFn: async () => (await mediaGet({ client, path: { workspaceId, mediaId } })).data,
    gcTime: 0,
  });
}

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

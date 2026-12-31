import {
  type Client,
  type MediaGetResponse,
  type MediaListResponse,
  type MediaUsageResponse,
  mediaClearAi,
  mediaDelete,
  mediaGet,
  mediaList,
  mediaUpdate,
  mediaUsage,
} from '@kronaut/sdk';
import { type InfiniteData, type QueryClient, queryOptions } from '@tanstack/react-query';
import { cursorPagesQuery } from '../../base/api/cursor-pages.ts';
import type { WriteKey } from '../../base/api/write-key.ts';

export type LibraryAsset = MediaListResponse['items'][number];
// How often an asset is used is known only once it was listed or its posts were read.
export type OpenAsset = Omit<LibraryAsset, 'usageCount'> & { readonly usageCount: number | null };
export type OwnAsset = Partial<MediaGetResponse>;
// One of two saves at once can be answered with the old state of what the other one changed, so each brings only its own.
export type SavedFields = Partial<Pick<MediaGetResponse, 'altText' | 'aiGenerated'>>;
export type LibraryKind = 'image' | 'video';
export type UsagePost = MediaUsageResponse['items'][number];

export function libraryKey(workspaceId: string) {
  return ['media', workspaceId] as const;
}

export function libraryLists(workspaceId: string) {
  return [...libraryKey(workspaceId), 'list'] as const;
}

export function libraryQuery(client: Client, workspaceId: string, kind: LibraryKind | null) {
  return cursorPagesQuery(
    [...libraryLists(workspaceId), kind ?? 'all'],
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
    queryFn: async (): Promise<OwnAsset> =>
      (await mediaGet({ client, path: { workspaceId, mediaId } })).data,
    gcTime: 0,
  });
}

// For a link from another page. The answer names no brand image and no count, and a link only ever leads to a video.
export function linkedQuery(client: Client, workspaceId: string, mediaId: string) {
  return queryOptions({
    queryKey: [...libraryKey(workspaceId), 'linked', mediaId],
    queryFn: async (): Promise<OpenAsset> => ({
      ...(await mediaGet({ client, path: { workspaceId, mediaId } })).data,
      brandImage: false,
      usageCount: null,
    }),
    gcTime: 0,
  });
}

export function putSaved(client: QueryClient, ref: Omit<AssetRef, 'client'>, saved: SavedFields) {
  const key = libraryKey(ref.workspaceId);
  client.setQueriesData<OwnAsset>({ queryKey: [...key, 'asset', ref.mediaId] }, (own) => ({
    ...own,
    ...saved,
  }));
  const withSaved = (page: MediaListResponse) => ({
    ...page,
    items: page.items.map((item) => (item.id === ref.mediaId ? { ...item, ...saved } : item)),
  });
  client.setQueriesData<InfiniteData<MediaListResponse>>(
    { queryKey: libraryLists(ref.workspaceId) },
    (list) => (list === undefined ? undefined : { ...list, pages: list.pages.map(withSaved) }),
  );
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

import { type Client, type MediaGetResponse, mediaGet } from '@kronaut/sdk';
import { type QueryClient, queryOptions } from '@tanstack/react-query';
import { errorStatus } from '../../base/api/errors.ts';
import type { Post } from './queries.ts';

export type MediaAsset = MediaGetResponse;

type WithMedia = Pick<Post, 'items' | 'variants'>;

function mediaIds(post: WithMedia): string[] {
  const items = [...post.items, ...post.variants.flatMap((variant) => variant.items)];
  return [
    ...new Set(
      items.flatMap((item) =>
        item.media.flatMap(({ mediaId, cover }) => (cover ? [mediaId, cover.mediaId] : [mediaId])),
      ),
    ),
  ].sort();
}

async function assetOf(client: Client, workspaceId: string, mediaId: string) {
  try {
    return (await mediaGet({ client, path: { workspaceId, mediaId } })).data;
  } catch (error) {
    if (errorStatus(error) === 404) return null;
    throw error;
  }
}

export function postMediaQuery(client: Client, workspaceId: string, post: WithMedia) {
  const ids = mediaIds(post);
  return queryOptions({
    queryKey: ['media', workspaceId, 'previews', ...ids],
    queryFn: async () => {
      const assets = await Promise.all(ids.map((id) => assetOf(client, workspaceId, id)));
      return assets.filter((asset) => asset !== null);
    },
    staleTime: 30 * 60_000,
  });
}

export function refreshPostMedia(queryClient: QueryClient) {
  return queryClient.invalidateQueries({
    queryKey: ['media'],
    predicate: ({ queryKey }) => queryKey[2] === 'previews',
  });
}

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

// These answers aren't kept. The server can take the note about a damaged file away at any time, for example with a
// preflight or a publish, it deletes a video any time after its day has come, and publishing can go on any time.
function soonOver({ original, clearsOn, clearingPaused }: MediaAsset): boolean {
  const due = clearsOn !== null && (clearingPaused || Date.parse(clearsOn) <= Date.now());
  return original === 'damaged' || due;
}

export function mediaQuery(client: Client, workspaceId: string, ids: readonly string[]) {
  return queryOptions({
    queryKey: ['media', workspaceId, 'previews', ...ids],
    queryFn: async () => {
      const assets = await Promise.all(ids.map((id) => assetOf(client, workspaceId, id)));
      return assets.filter((asset) => asset !== null);
    },
    staleTime: ({ state }) => (state.data?.some(soonOver) === true ? 0 : 30 * 60_000),
  });
}

export function postMediaQuery(client: Client, workspaceId: string, post: WithMedia) {
  return mediaQuery(client, workspaceId, mediaIds(post));
}

export function refreshPostMedia(queryClient: QueryClient) {
  return queryClient.invalidateQueries({
    queryKey: ['media'],
    predicate: ({ queryKey }) => queryKey[2] === 'previews',
  });
}

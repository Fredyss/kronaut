import { type Client, mediaGet } from '@kronaut/sdk';
import { queryOptions } from '@tanstack/react-query';
import { libraryImage } from './from-post.ts';

// Read once for each visit, so the form starts with the description the library has now.
export function startImageQuery(client: Client, workspaceId: string, mediaId: string) {
  return queryOptions({
    queryKey: ['compose-image', workspaceId, mediaId],
    queryFn: async () =>
      libraryImage((await mediaGet({ client, path: { workspaceId, mediaId } })).data),
    staleTime: Number.POSITIVE_INFINITY,
    gcTime: 0,
  });
}

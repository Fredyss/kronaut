import { type Client, mediaGet } from '@kronaut/sdk';
import { queryOptions } from '@tanstack/react-query';
import { isUnauthenticated } from '../../base/api/errors.ts';
import { libraryImage } from './from-post.ts';

async function readImage(client: Client, workspaceId: string, mediaId: string) {
  try {
    return libraryImage((await mediaGet({ client, path: { workspaceId, mediaId } })).data);
  } catch (error) {
    if (isUnauthenticated(error)) throw error;
    return null;
  }
}

// Read once for each visit, so the form starts with the description the library has now. A failure
// counts as an answer too: a query in error is read again on focus, which would take the form away.
export function startImageQuery(client: Client, workspaceId: string, mediaId: string) {
  return queryOptions({
    queryKey: ['compose-image', workspaceId, mediaId],
    queryFn: () => readImage(client, workspaceId, mediaId),
    staleTime: Number.POSITIVE_INFINITY,
    gcTime: 0,
  });
}

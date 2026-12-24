import { type Client, mediaGet } from '@kronaut/sdk';
import { queryOptions } from '@tanstack/react-query';
import { isUnauthenticated } from '../../base/api/errors.ts';
import { sleep, withRetry } from '../../base/api/retry.ts';
import { libraryImage } from './from-post.ts';

type ImagePath = Readonly<Record<'workspaceId' | 'mediaId', string>>;

async function readImage(client: Client, path: ImagePath, signal: AbortSignal) {
  const read = () => mediaGet({ client, path, signal });
  try {
    return libraryImage((await withRetry({ wait: sleep }, signal, read)).data);
  } catch (error) {
    if (isUnauthenticated(error)) throw error;
    return null;
  }
}

// Read once for each visit, so the form starts with the description the library has now. A failure
// that stays counts as an answer too: a query in error is read again on focus, which would take the
// form away.
export function startImageQuery(client: Client, workspaceId: string, mediaId: string) {
  return queryOptions({
    queryKey: ['compose-image', workspaceId, mediaId],
    queryFn: ({ signal }) => readImage(client, { workspaceId, mediaId }, signal),
    staleTime: Number.POSITIVE_INFINITY,
    gcTime: 0,
  });
}

import { createApiClient } from '@kronaut/sdk';
import { QueryClient } from '@tanstack/react-query';
import { expect, it } from 'vitest';
import { libraryLists } from '../../lists/media/queries.ts';
import { postMediaQuery } from '../posts/post-media.ts';
import { postKey } from '../posts/queries.ts';
import { waitingPostsQuery } from '../posts/waiting.ts';
import { refreshMedia } from './refresh-media.ts';

const client = createApiClient({ baseUrl: 'http://kronaut.test' });

it('reads everything again that can show the note about a damaged file', () => {
  const queryClient = new QueryClient();
  const keysOf = (workspaceId: string) => [
    libraryLists(workspaceId),
    postMediaQuery(client, workspaceId, { items: [], variants: [] }).queryKey,
    waitingPostsQuery(client, workspaceId).queryKey,
    [...postKey(workspaceId, 'post_1'), 'preflight', 1],
  ];
  const stale = (workspaceId: string) =>
    keysOf(workspaceId).map((key) => queryClient.getQueryState(key)?.isInvalidated);
  for (const key of [...keysOf('ws_1'), ...keysOf('ws_2')]) queryClient.setQueryData(key, []);
  refreshMedia(queryClient, 'ws_1');
  expect(stale('ws_1')).toEqual([true, true, true, true]);
  expect(stale('ws_2')).toEqual([false, false, false, false]);
});

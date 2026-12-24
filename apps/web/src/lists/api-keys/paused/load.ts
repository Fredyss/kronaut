import { type useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import { useApiClient } from '../../../base/api/client.ts';
import { restorePauseQuery } from '../../../records/restore-pause/queries.ts';
import { connectedAgentsQuery } from '../connected.ts';
import type { ApiKey } from '../queries.ts';

type Keys = Pick<
  ReturnType<typeof useInfiniteQuery<unknown, Error, { pages: { items: readonly ApiKey[] }[] }>>,
  'data' | 'hasNextPage' | 'isFetchingNextPage' | 'isFetchNextPageError' | 'fetchNextPage'
>;

// The list is newest first, so a paused key can sit on a page nobody asked for yet.
export function useLoadPaused(workspaceId: string, keys: Keys): void {
  const client = useApiClient();
  const waiting = useQuery(restorePauseQuery(client, workspaceId)).data?.agents ?? 0;
  const agents = useQuery(connectedAgentsQuery(client, workspaceId)).data;
  const { data, hasNextPage, isFetchingNextPage, isFetchNextPageError, fetchNextPage } = keys;
  const shown =
    (data?.pages ?? []).flatMap(({ items }) => items).filter(({ status }) => status === 'paused')
      .length + (agents ?? []).filter(({ paused }) => paused).length;
  const more = agents !== undefined && waiting > shown && hasNextPage;
  const idle = !isFetchingNextPage && !isFetchNextPageError;
  useEffect(() => {
    if (more && idle) void fetchNextPage();
  }, [more, idle, fetchNextPage]);
}

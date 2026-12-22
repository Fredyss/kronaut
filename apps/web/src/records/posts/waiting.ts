import { type Client, postsList } from '@kronaut/sdk';
import { queryOptions } from '@tanstack/react-query';
import { type PostList, type PostSummary, postsKey } from './queries.ts';

const WAITING_LIMIT = '100';

function byTime(a: PostSummary, b: PostSummary): number {
  if (a.scheduleLocal === b.scheduleLocal) return a.id < b.id ? -1 : 1;
  if (a.scheduleLocal === null) return 1;
  if (b.scheduleLocal === null) return -1;
  return a.scheduleLocal < b.scheduleLocal ? -1 : 1;
}

export function waitingIn({ items, truncated }: PostList): PostList {
  const waiting = items.filter((post) => post.publishSummary === 'in_review');
  return { items: waiting.sort(byTime), truncated };
}

export function waitingPostsQuery(client: Client, workspaceId: string, brand?: string) {
  const query = {
    unscheduled: 'true',
    limit: WAITING_LIMIT,
    ...(brand === undefined ? {} : { brand }),
  };
  return queryOptions({
    queryKey: [...postsKey(workspaceId), 'waiting', brand],
    queryFn: async () =>
      waitingIn((await postsList({ client, path: { workspaceId }, query })).data),
  });
}

import { type Client, postsList } from '@kronaut/sdk';
import { queryOptions } from '@tanstack/react-query';
import { type PostList, type PostSummary, postsKey } from './queries.ts';

const WAITING_LIMIT = '100';

// A post can still hold the time of an earlier request, so the time shown is the one this request asks for.
function atAskedTime(post: PostSummary): PostSummary {
  if (post.approvalRequest == null) return post;
  const { scheduleLocal, scheduleTz } = post.approvalRequest;
  return { ...post, scheduleLocal, scheduleTz };
}

export function waitingPostsQuery(client: Client, workspaceId: string, brand?: string) {
  const query = {
    waiting: 'for_me',
    limit: WAITING_LIMIT,
    ...(brand === undefined ? {} : { brand }),
  };
  return queryOptions({
    queryKey: [...postsKey(workspaceId), 'waiting', brand],
    queryFn: async (): Promise<PostList> => {
      const { items, truncated } = (await postsList({ client, path: { workspaceId }, query })).data;
      return { items: items.map(atAskedTime), truncated };
    },
  });
}

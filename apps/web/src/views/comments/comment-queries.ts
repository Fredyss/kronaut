import { type Client, type CommentsListResponse, commentsCreate, commentsList } from '@kronaut/sdk';
import {
  type InfiniteData,
  infiniteQueryOptions,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query';
import { useApiClient } from '../../base/api/client.ts';
import { useWriteKey } from '../../base/api/write-key.ts';

export type PostComment = CommentsListResponse['items'][number];

export interface Thread {
  readonly root: PostComment;
  readonly replies: readonly PostComment[];
}

const REFRESH_MS = 30_000;

export function refreshDelay(): number | false {
  return document.visibilityState === 'visible' ? REFRESH_MS : false;
}

function commentsKey(workspaceId: string, postId: string) {
  return ['comments', workspaceId, postId] as const;
}

export function commentsQuery(client: Client, workspaceId: string, postId: string) {
  return infiniteQueryOptions({
    queryKey: commentsKey(workspaceId, postId),
    queryFn: async ({ pageParam }) => {
      const query = pageParam === null ? {} : { cursor: pageParam };
      return (await commentsList({ client, path: { workspaceId, postId }, query })).data;
    },
    initialPageParam: null as string | null,
    getNextPageParam: (page) => page.nextCursor,
    refetchInterval: refreshDelay,
  });
}

export function flatten(pages: readonly { readonly items: readonly PostComment[] }[]) {
  const all = pages.flatMap((page) => page.items);
  const last = new Map(all.map((comment, index) => [comment.id, index]));
  return all.filter((comment, index) => last.get(comment.id) === index);
}

type Cached = InfiniteData<CommentsListResponse, string | null>;

function withComment(data: Cached | undefined, created: PostComment): Cached | undefined {
  if (data === undefined || data.pages.length === 0) return data;
  const pages = data.pages.map((page, index) =>
    index === data.pages.length - 1 ? { ...page, items: [...page.items, created] } : page,
  );
  return { ...data, pages };
}

export function threads(comments: readonly PostComment[]): Thread[] {
  const byId = new Map(comments.map((comment) => [comment.id, comment]));
  const rootOf = (comment: PostComment): string => {
    const seen = new Set<string>();
    let current = comment;
    while (current.parentId !== null && !seen.has(current.id)) {
      seen.add(current.id);
      const parent = byId.get(current.parentId);
      if (parent === undefined) break;
      current = parent;
    }
    return current.id;
  };
  const grouped = new Map<string, { root: PostComment; replies: PostComment[] }>();
  for (const comment of comments) {
    const rootId = rootOf(comment);
    if (rootId === comment.id) grouped.set(rootId, { root: comment, replies: [] });
    else grouped.get(rootId)?.replies.push(comment);
  }
  return [...grouped.values()];
}

interface NewComment {
  readonly body: string;
  readonly parentId?: string;
}

export function useAddComment(workspaceId: string, postId: string) {
  const client = useApiClient();
  const queryClient = useQueryClient();
  const key = useWriteKey('create');
  return useMutation({
    mutationFn: async (comment: NewComment) => {
      const parent = comment.parentId === undefined ? {} : { parentId: comment.parentId };
      const body = { body: comment.body, ...parent };
      const path = { workspaceId, postId };
      return (await key.send({ path, body }, (keyed) => commentsCreate({ client, ...keyed }))).data;
    },
    onSuccess: (response) => {
      key.done();
      const queryKey = commentsKey(workspaceId, postId);
      const more = queryClient.getQueryData<Cached>(queryKey)?.pages.at(-1)?.nextCursor != null;
      queryClient.setQueryData<Cached>(queryKey, (data) => withComment(data, response));
      // A refetch of the loaded pages would drop the new comment while its own page isn't loaded.
      return more ? undefined : queryClient.invalidateQueries({ queryKey });
    },
    onError: (error) => {
      key.failed(error);
      return queryClient.invalidateQueries({ queryKey: commentsKey(workspaceId, postId) });
    },
  });
}

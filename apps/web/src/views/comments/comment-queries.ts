import { type Client, type CommentsListResponse, commentsCreate, commentsList } from '@kronaut/sdk';
import { infiniteQueryOptions, useMutation, useQueryClient } from '@tanstack/react-query';
import { useRef } from 'react';
import { useApiClient } from '../../base/api/client.ts';
import { idempotency, type Keyed, keyFor } from '../../base/api/idempotency.ts';

export type PostComment = CommentsListResponse['items'][number];

export interface Thread {
  readonly root: PostComment;
  readonly replies: readonly PostComment[];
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
  });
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

export interface NewComment {
  readonly body: string;
  readonly parentId?: string;
}

export function useAddComment(workspaceId: string, postId: string) {
  const client = useApiClient();
  const queryClient = useQueryClient();
  const keyed = useRef<Keyed | null>(null);
  return useMutation({
    mutationFn: (comment: NewComment) => {
      keyed.current = keyFor(keyed.current, JSON.stringify([comment.parentId, comment.body]));
      const headers = idempotency(keyed.current);
      return commentsCreate({ client, path: { workspaceId, postId }, headers, body: comment });
    },
    onSuccess: () => {
      keyed.current = null;
      return queryClient.invalidateQueries({ queryKey: commentsKey(workspaceId, postId) });
    },
  });
}

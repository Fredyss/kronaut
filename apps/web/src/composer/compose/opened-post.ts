import type { Client } from '@kronaut/sdk';
import { type QueryClient, queryOptions } from '@tanstack/react-query';
import { approvalPolicyQuery } from '../../records/approval-policy/queries.ts';
import { channelsQuery } from '../../records/channels/queries.ts';
import { postMediaQuery } from '../../records/posts/post-media.ts';
import { postQuery } from '../../records/posts/queries.ts';
import { fromPost } from './from-post.ts';

export interface OpenScope {
  readonly client: Client;
  readonly queryClient: QueryClient;
  readonly workspaceId: string;
}

async function loadOpened({ client, queryClient, workspaceId }: OpenScope, postId: string) {
  const [post, channels] = await Promise.all([
    queryClient.fetchQuery({ ...postQuery(client, workspaceId, postId), staleTime: 0 }),
    queryClient.fetchQuery(channelsQuery(client, workspaceId)),
    queryClient.prefetchQuery(approvalPolicyQuery(client, workspaceId)),
  ]);
  const media = postMediaQuery(client, workspaceId, post);
  const assets = await queryClient.fetchQuery({ ...media, staleTime: 0 });
  const byId = new Map(assets.map((asset) => [asset.id, asset]));
  return { post, channels, result: fromPost(post, byId, channels) };
}

export type OpenedPostData = Awaited<ReturnType<typeof loadOpened>>;

export function openedPostQuery(scope: OpenScope, postId: string, loads: number) {
  return queryOptions({
    queryKey: ['compose-open', scope.workspaceId, postId, loads],
    queryFn: () => loadOpened(scope, postId),
    staleTime: Number.POSITIVE_INFINITY,
    gcTime: 0,
  });
}

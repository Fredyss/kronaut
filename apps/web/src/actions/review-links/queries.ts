import { type Client, type ReviewLinksListResponse, reviewLinksList } from '@kronaut/sdk';
import { queryOptions } from '@tanstack/react-query';

export type ReviewLink = ReviewLinksListResponse['items'][number];

export function reviewLinksKey(workspaceId: string) {
  return ['review-links', workspaceId] as const;
}

export function reviewLinksQuery(client: Client, workspaceId: string) {
  return queryOptions({
    queryKey: reviewLinksKey(workspaceId),
    queryFn: async () => (await reviewLinksList({ client, path: { workspaceId } })).data.items,
  });
}

import { type Client, type ReviewLinksListResponse, reviewLinksList } from '@kronaut/sdk';
import { cursorPagesQuery } from '../../base/api/cursor-pages.ts';

export type ReviewLink = ReviewLinksListResponse['items'][number];

export function reviewLinksKey(workspaceId: string) {
  return ['review-links', workspaceId] as const;
}

export function reviewLinksQuery(client: Client, workspaceId: string) {
  return cursorPagesQuery(
    reviewLinksKey(workspaceId),
    async (query) => (await reviewLinksList({ client, path: { workspaceId }, query })).data,
  );
}

import type { QueryClient } from '@tanstack/react-query';

// The note about a damaged file is also in the lists of posts, and the checks of a post are kept below the post.
export function mediaRecords(workspaceId: string) {
  return [
    ['media', workspaceId],
    ['posts', workspaceId],
  ] as const;
}

export function refreshMedia(queryClient: QueryClient, workspaceId: string): void {
  for (const queryKey of mediaRecords(workspaceId)) {
    void queryClient.invalidateQueries({ queryKey });
  }
}

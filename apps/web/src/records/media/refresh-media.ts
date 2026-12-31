import type { QueryClient } from '@tanstack/react-query';

// The note about a damaged file is also in the lists of posts, and the checks of a post are kept below the post.
export function refreshMedia(queryClient: QueryClient, workspaceId: string): void {
  for (const records of ['media', 'posts']) {
    void queryClient.invalidateQueries({ queryKey: [records, workspaceId] });
  }
}

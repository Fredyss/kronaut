import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { refreshMedia } from './refresh-media.ts';

// The server reads a damaged file again before it uses it, and takes the note away from one that is good again. So the
// media and the posts are read once more when the page still has the note beside something that worked.
export function useGoodAgain(
  workspaceId: string,
  { damaged, worked }: { readonly damaged: boolean; readonly worked: boolean },
): void {
  const queryClient = useQueryClient();
  const stale = damaged && worked;
  useEffect(() => {
    if (stale) refreshMedia(queryClient, workspaceId);
  }, [stale, workspaceId, queryClient]);
}

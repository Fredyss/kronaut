import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { refreshMedia } from './refresh-media.ts';

interface Note {
  // Null while the page has no file, or hasn't read it.
  readonly shown: boolean | null;
  // What the server has just said about the file; null while it has said nothing.
  readonly said: boolean | null;
}

// A preflight, a publish and a brand image read a damaged file again, and take the note away from one that is good. So
// the media and the posts are read once more when the note on the page isn't what the server says.
export function useNoteInStep(workspaceId: string, { shown, said }: Note): void {
  const queryClient = useQueryClient();
  const stale = shown !== null && said !== null && shown !== said;
  useEffect(() => {
    if (stale) refreshMedia(queryClient, workspaceId);
  }, [stale, workspaceId, queryClient]);
}

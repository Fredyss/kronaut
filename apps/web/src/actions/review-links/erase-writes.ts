import { type Client, reviewLinksErasePreview, reviewLinksEraseReviewer } from '@kronaut/sdk';
import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query';
import { useApiClient } from '../../base/api/client.ts';
import { type Says, stepOf } from '../../base/api/write-failure.ts';
import { m as settingsText } from '../../i18n/settings.ts';

const SAYS: Says = {
  codes: { conflict: () => settingsText.settings_erase_reviewer_new_link() },
};

export function erasurePreviewQuery(client: Client, workspaceId: string, reviewLinkId: string) {
  return queryOptions({
    queryKey: ['reviewer-erasure', workspaceId, reviewLinkId],
    queryFn: async () =>
      (await reviewLinksErasePreview({ client, path: { workspaceId, reviewLinkId } })).data,
    staleTime: 0,
    gcTime: 0,
  });
}

// Comments and approvals show the reviewer too, so everything on screen is read again.
export function useEraseReviewer(workspaceId: string, onErased: () => void) {
  const client = useApiClient();
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: async (reviewLinkId: string) => {
      await reviewLinksEraseReviewer({ client, path: { workspaceId, reviewLinkId } });
    },
    onSuccess: onErased,
    onSettled: () => queryClient.invalidateQueries(),
  });
  return { ...mutation, ...stepOf(mutation.error, SAYS) };
}

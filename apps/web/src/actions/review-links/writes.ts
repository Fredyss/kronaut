import { type ReviewLinksCreateData, reviewLinksCreate, reviewLinksRevoke } from '@kronaut/sdk';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useApiClient } from '../../base/api/client.ts';
import { idempotency, keyFor } from '../../base/api/idempotency.ts';
import { reviewLinksKey } from './queries.ts';

type CreateBody = ReviewLinksCreateData['body'];

export function useCreateReviewLink(workspaceId: string) {
  const client = useApiClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (body: CreateBody) =>
      (await reviewLinksCreate({ client, path: { workspaceId }, body })).data,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: reviewLinksKey(workspaceId) }),
  });
}

export function useRevokeReviewLink(workspaceId: string) {
  const client = useApiClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (reviewLinkId: string) => {
      await reviewLinksRevoke({
        client,
        path: { workspaceId, reviewLinkId },
        headers: idempotency(keyFor(null, reviewLinkId)),
      });
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: reviewLinksKey(workspaceId) }),
  });
}

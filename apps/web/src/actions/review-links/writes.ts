import { type ReviewLinksCreateData, reviewLinksCreate, reviewLinksRevoke } from '@kronaut/sdk';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useApiClient } from '../../base/api/client.ts';
import { useWriteKeys } from '../../base/api/write-key.ts';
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
  const keyFor = useWriteKeys('delete');
  return useMutation({
    mutationFn: async (reviewLinkId: string) => {
      const path = { workspaceId, reviewLinkId };
      await keyFor(reviewLinkId).send({ path }, (keyed) => reviewLinksRevoke({ client, ...keyed }));
    },
    onSuccess: (_data, reviewLinkId) => keyFor(reviewLinkId).done(),
    onError: (error, reviewLinkId) => keyFor(reviewLinkId).failed(error),
    onSettled: () => queryClient.invalidateQueries({ queryKey: reviewLinksKey(workspaceId) }),
  });
}

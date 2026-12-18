import { type ReviewLinksCreateData, reviewLinksCreate, reviewLinksRevoke } from '@kronaut/sdk';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useApiClient } from '../../base/api/client.ts';
import { useKeyedWrite } from '../../base/api/keyed-write.ts';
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
  return useKeyedWrite(
    {
      kind: 'delete',
      request: (reviewLinkId: string) => ({ path: { workspaceId, reviewLinkId } }),
      route: (client, keyed) => reviewLinksRevoke({ client, ...keyed }),
      target: (reviewLinkId) => reviewLinkId,
    },
    { refresh: () => [reviewLinksKey(workspaceId)], report: 'toast' },
  );
}

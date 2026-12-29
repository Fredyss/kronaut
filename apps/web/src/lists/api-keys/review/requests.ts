import {
  type AuthAccessReviewResponse,
  authAccessReview,
  authAccessReviewConfirm,
  type Client,
} from '@kronaut/sdk';
import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query';
import { useApiClient } from '../../../base/api/client.ts';
import { meQuery } from '../../../base/api/me.ts';

export type Sponsored = AuthAccessReviewResponse['items'][number];

export const SPONSORED_KEY = ['access-review'] as const;

export function sponsoredQuery(client: Client) {
  return queryOptions({
    queryKey: SPONSORED_KEY,
    queryFn: async () => (await authAccessReview({ client })).data.items,
    staleTime: 0,
  });
}

export function useConfirmReview(onConfirmed: () => Promise<void>) {
  const client = useApiClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (shown: readonly string[]) => {
      await authAccessReviewConfirm({ client, body: { shown: [...shown] } });
      const me = await queryClient.fetchQuery({ ...meQuery(client), staleTime: 0 });
      return { again: me.accessReviewDue };
    },
    onSuccess: async ({ again }) => {
      if (again) await queryClient.invalidateQueries({ queryKey: SPONSORED_KEY });
      else await onConfirmed();
    },
    onError: () => queryClient.invalidateQueries({ queryKey: SPONSORED_KEY }),
  });
}

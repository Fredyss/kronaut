import {
  type Client,
  type StandingApprovalsListResponse,
  standingApprovalsList,
} from '@kronaut/sdk';
import { queryOptions } from '@tanstack/react-query';

export type StandingApproval = StandingApprovalsListResponse['items'][number];

export function standingApprovalsKey(workspaceId: string) {
  return ['standing-approvals', workspaceId] as const;
}

export function standingApprovalsQuery(client: Client, workspaceId: string) {
  return queryOptions({
    queryKey: standingApprovalsKey(workspaceId),
    queryFn: async () =>
      (await standingApprovalsList({ client, path: { workspaceId }, query: { live: 'true' } })).data
        .items,
    staleTime: 30_000,
  });
}

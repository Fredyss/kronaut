import { useQuery } from '@tanstack/react-query';
import { useApiClient } from '../../base/api/client.ts';
import { type Me, meQuery } from '../../base/api/me.ts';
import {
  approvalPolicyQuery,
  approvalRequired,
  policyForBrands,
} from '../../records/approval-policy/queries.ts';
import { type Channel, channelsQuery } from '../../records/channels/queries.ts';
import type { Post } from '../../records/posts/queries.ts';
import { type ApprovalRequest, approvalRequestsQuery } from './queries.ts';

export interface Approval {
  readonly me: Me;
  readonly request: ApprovalRequest | undefined;
  readonly channels: readonly Channel[];
  readonly required: boolean;
  readonly openedByMe: boolean;
  readonly canDecide: boolean;
  readonly ownBlocked: boolean;
}

function openedBy(request: ApprovalRequest | undefined, me: Me): boolean {
  return request?.requestedBy.kind === 'user' && request.requestedBy.id === me.user.id;
}

export function useApproval(workspaceId: string, post: Post): Approval | null {
  const client = useApiClient();
  const me = useQuery(meQuery(client)).data;
  const requests = useQuery(approvalRequestsQuery(client, workspaceId, post.id));
  const policy = useQuery(approvalPolicyQuery(client, workspaceId)).data;
  const channels = useQuery(channelsQuery(client, workspaceId)).data ?? [];
  if (me === undefined || requests.data === undefined) return null;
  const brandIds = channels
    .filter((channel) => post.destinations.some((d) => d.accountId === channel.id))
    .map((channel) => channel.brandId);
  const [request] = requests.data;
  const approver =
    request?.state === 'open' &&
    me.workspaces.find((w) => w.id === workspaceId)?.canApprove === true;
  const selfAllowed = policy !== undefined && policyForBrands(policy, brandIds).allowSelfApproval;
  const own = request?.isOwnRequest === true;
  return {
    me,
    request,
    channels,
    required: approvalRequired(policy, brandIds),
    openedByMe: openedBy(request, me),
    canDecide: approver && (!own || selfAllowed),
    ownBlocked: approver && own && policy !== undefined && !selfAllowed,
  };
}

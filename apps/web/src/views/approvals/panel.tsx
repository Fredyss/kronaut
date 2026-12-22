import { useQuery } from '@tanstack/react-query';
import { useApiClient } from '../../base/api/client.ts';
import { type Me, meQuery } from '../../base/api/me.ts';
import { m } from '../../base/locale/i18n.ts';
import { ContentWarnings } from '../../base/ui/content-warnings.tsx';
import {
  approvalPolicyQuery,
  approvalRequired,
  type PolicyResponse,
  policyForBrands,
} from '../../records/approval-policy/queries.ts';
import { type Channel, channelsQuery } from '../../records/channels/queries.ts';
import type { Post } from '../../records/posts/queries.ts';
import type { PostScope } from './actions.ts';
import { RequestApproval, ScheduleApproved, ScheduleUnbound } from './follow-up.tsx';
import { DecideActions, WithdrawAction } from './open-actions.tsx';
import { type ApprovalRequest, approvalRequestsQuery } from './queries.ts';
import { boundSlot, RequestSummary } from './summary.tsx';

interface Viewer {
  readonly me: Me;
  readonly canApprove: boolean;
  readonly policy: PolicyResponse | undefined;
  readonly brandIds: readonly (string | null)[];
  readonly channels: readonly Channel[];
}

function openedByMe(request: ApprovalRequest, me: Me): boolean {
  return request.requestedBy.kind === 'user' && request.requestedBy.id === me.user.id;
}

function OpenActions({ scope, post, request, viewer }: Actions) {
  const selfAllowed =
    viewer.policy !== undefined &&
    policyForBrands(viewer.policy, viewer.brandIds).allowSelfApproval;
  const canDecide = viewer.canApprove && (!request.isOwnRequest || selfAllowed);
  return (
    <>
      {canDecide ? (
        <DecideActions
          key={request.id}
          scope={scope}
          source={{ request, post, channels: viewer.channels }}
        />
      ) : null}
      {openedByMe(request, viewer.me) ? (
        <WithdrawAction scope={scope} requestId={request.id} />
      ) : null}
    </>
  );
}

interface Actions {
  readonly scope: PostScope;
  readonly post: Post;
  readonly request: ApprovalRequest;
  readonly viewer: Viewer;
}

function RequestActions(props: Actions) {
  const { scope, post, request } = props;
  if (request.state === 'open') return <OpenActions {...props} />;
  if (post.publishSummary !== 'draft') return null;
  if (request.state !== 'approved') {
    return <RequestApproval scope={scope} version={post.version} again />;
  }
  const slot = boundSlot(request);
  return slot === null ? (
    <ScheduleUnbound scope={scope} version={post.version} />
  ) : (
    <ScheduleApproved scope={scope} version={post.version} slot={slot} />
  );
}

export function ApprovalSection({ workspaceId, post }: { workspaceId: string; post: Post }) {
  const client = useApiClient();
  const me = useQuery(meQuery(client)).data;
  const requests = useQuery(approvalRequestsQuery(client, workspaceId, post.id));
  const policy = useQuery(approvalPolicyQuery(client, workspaceId)).data;
  const channels = useQuery(channelsQuery(client, workspaceId)).data ?? [];
  const brandIds = channels
    .filter((channel) => post.destinations.some((d) => d.accountId === channel.id))
    .map((channel) => channel.brandId);
  if (me === undefined || requests.data === undefined) return null;
  const scope = { workspaceId, postId: post.id };
  const request = requests.data[0];
  if (request === undefined) {
    if (post.publishSummary !== 'draft' || !approvalRequired(policy, brandIds)) return null;
    return <RequestApproval scope={scope} version={post.version} again={false} />;
  }
  const canApprove = me.workspaces.find((w) => w.id === workspaceId)?.canApprove === true;
  const viewer = { me, canApprove, policy, brandIds, channels };
  return (
    <section className="flex flex-col gap-3 rounded-xl border p-4">
      <h2 className="font-medium text-lg">{m.approval_title()}</h2>
      <RequestSummary request={request} meId={me.user.id} />
      {request.warnings === null ? null : <ContentWarnings warnings={request.warnings} />}
      <RequestActions scope={scope} post={post} request={request} viewer={viewer} />
    </section>
  );
}

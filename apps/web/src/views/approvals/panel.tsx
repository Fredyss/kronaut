import { ContentWarnings } from '../../base/ui/content-warnings.tsx';
import { m as postText } from '../../i18n/post.ts';
import type { Post } from '../../records/posts/queries.ts';
import type { Decision } from './actions.ts';
import { RequestApproval, ScheduleApproved, ScheduleUnbound } from './follow-up.tsx';
import { DecideActions, WithdrawAction } from './open-actions.tsx';
import type { ApprovalRequest } from './queries.ts';
import { boundSlot, coveredStates, RequestNote, RequestSummary } from './summary.tsx';
import { type Approval, useApproval } from './use-approval.ts';

function RequestWarnings({ request }: { readonly request: ApprovalRequest }) {
  return request.warnings === null ? null : <ContentWarnings warnings={request.warnings} />;
}

interface SectionProps {
  readonly workspaceId: string;
  readonly post: Post;
}

function RequestActions({
  workspaceId,
  post,
  approval,
}: SectionProps & { readonly approval: Approval }) {
  const { request, openedByMe, ownBlocked } = approval;
  const scope = { workspaceId, postId: post.id };
  if (request?.state === 'open') {
    return (
      <>
        {ownBlocked ? (
          <p className="text-muted-foreground text-sm">{postText.approval_self()}</p>
        ) : null}
        {openedByMe ? <WithdrawAction scope={scope} requestId={request.id} /> : null}
      </>
    );
  }
  const left = request?.state === 'approved' && coveredStates(post, request).includes('draft');
  if (post.publishSummary !== 'draft' && !left) return null;
  if (request?.state !== 'approved') {
    return <RequestApproval scope={scope} version={post.version} again={request !== undefined} />;
  }
  const slot = boundSlot(request);
  return slot === null ? (
    <ScheduleUnbound scope={scope} version={post.version} />
  ) : (
    <ScheduleApproved scope={scope} version={post.version} slot={slot} />
  );
}

export function ApprovalSection({ workspaceId, post }: SectionProps) {
  const approval = useApproval(workspaceId, post);
  if (approval === null) return null;
  const { request, me, required, canDecide } = approval;
  const actions = <RequestActions workspaceId={workspaceId} post={post} approval={approval} />;
  if (request === undefined) {
    return post.publishSummary === 'draft' && required ? actions : null;
  }
  return (
    <>
      <RequestNote request={request} meId={me.user.id} />
      <section id="approval" className="flex scroll-mt-4 flex-col gap-3">
        <h2 className="font-medium text-[13px] text-muted-foreground">
          {postText.approval_title()}
        </h2>
        <RequestSummary request={request} meId={me.user.id} />
        {canDecide ? null : <RequestWarnings request={request} />}
        {actions}
      </section>
    </>
  );
}

export interface DecisionBarProps extends SectionProps {
  readonly arrived: boolean;
  onDecided(decision: Decision, request: ApprovalRequest): void;
  saveNote?: ((note: string) => Promise<unknown>) | undefined;
}

export function DecisionBar({ workspaceId, post, arrived, onDecided, saveNote }: DecisionBarProps) {
  const approval = useApproval(workspaceId, post);
  if (approval?.request === undefined || !approval.canDecide) return null;
  const { request, channels } = approval;
  return (
    <section
      aria-label={postText.decision_label()}
      className="mx-auto flex max-h-[45svh] w-full max-w-xl flex-col gap-3 overflow-y-auto px-4 pt-3 lg:pt-3.5"
    >
      <RequestWarnings request={request} />
      <DecideActions
        key={request.id}
        scope={{ workspaceId, postId: post.id }}
        source={{ request, post, channels }}
        arrived={arrived}
        onDecided={onDecided}
        saveNote={saveNote}
      />
    </section>
  );
}

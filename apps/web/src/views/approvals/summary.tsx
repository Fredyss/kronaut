import { cn } from '@kronaut/ui';
import { useFormat, useWallFormat } from '../../base/locale/format.ts';
import { m } from '../../base/locale/i18n.ts';
import { m as postText } from '../../i18n/post.ts';
import type { Post } from '../../records/posts/queries.ts';
import { stateLabel, voidReasonLabel } from './messages.ts';
import type { ApprovalRequest } from './queries.ts';

const DOT: Partial<Record<ApprovalRequest['state'], string>> = {
  open: 'bg-waiting',
  approved: 'bg-approved',
};

type Decision = ApprovalRequest['decisions'][number]['decision'];

function decisionLabel(decision: Decision): string {
  if (decision === 'approve') return postText.approval_state_approved();
  if (decision === 'reject') return postText.approval_state_rejected();
  return postText.approval_changes_requested();
}

function requesterLine(request: ApprovalRequest, meId: string, when: string): string {
  if (request.requestedBy.kind === 'grant') return postText.approval_requested_by_key({ when });
  return request.requestedBy.id === meId
    ? postText.approval_requested_by_you({ when })
    : postText.approval_requested_by_member({ when });
}

// A request can cover some of the channels only, so the post's own state doesn't tell whether these went on.
export function coveredStates(post: Post, request: ApprovalRequest) {
  const ids = new Set(request.destinations.map(({ destinationId }) => destinationId));
  const live = post.destinations.filter(({ state }) => state !== 'canceled');
  const covered = live.filter(({ id }) => ids.has(id));
  return (covered.length === 0 ? live : covered).map(({ state }) => state);
}

export function boundSlot(request: ApprovalRequest) {
  const slot = request.destinations.find((d) => d.scheduleBound);
  if (slot?.shownLocal == null || slot.shownTz === null) return null;
  return { local: slot.shownLocal, tz: slot.shownTz, tolerance: slot.toleranceMin ?? 0 };
}

function BoundLine({ request }: { readonly request: ApprovalRequest }) {
  const wall = useWallFormat();
  const slot = boundSlot(request);
  if (slot === null) return null;
  return (
    <p className="text-sm">
      {m.approval_bound({ when: wall(slot.local), tz: slot.tz })}
      {slot.tolerance === 0 ? null : ` ${postText.approval_tolerance({ count: slot.tolerance })}`}
    </p>
  );
}

function noteHeading(request: ApprovalRequest, meId: string): string {
  if (request.requestedBy.kind === 'grant') return postText.note_from_key();
  return request.requestedBy.id === meId ? postText.note_from_you() : postText.note_from_member();
}

export function RequestNote({ request, meId }: SummaryProps) {
  if (request.note === null) return null;
  return (
    <figure className="flex flex-col gap-2.5">
      <figcaption className="font-medium text-[13px] text-muted-foreground">
        {noteHeading(request, meId)}
      </figcaption>
      <blockquote className="whitespace-pre-wrap break-words text-[15px] leading-relaxed">
        {request.note}
      </blockquote>
    </figure>
  );
}

function StateLine({ request }: { readonly request: ApprovalRequest }) {
  const approved = request.decisions.filter((d) => d.decision === 'approve').length;
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
      <span className="flex items-center gap-2 font-medium">
        <span
          aria-hidden="true"
          className={cn('size-2 rounded-full', DOT[request.state] ?? 'bg-muted-foreground')}
        />
        <span>{stateLabel(request.state)}</span>
      </span>
      <span className="text-muted-foreground">
        {postText.approval_progress({ approved, count: request.requiredApprovals })}
      </span>
    </div>
  );
}

interface SummaryProps {
  readonly request: ApprovalRequest;
  readonly meId: string;
}

export function RequestSummary({ request, meId }: SummaryProps) {
  const format = useFormat(null);
  return (
    <div className="flex flex-col gap-3">
      <StateLine request={request} />
      {request.voidReason === null ? null : (
        <p className="text-sm">{voidReasonLabel(request.voidReason)}</p>
      )}
      <BoundLine request={request} />
      <p className="text-muted-foreground text-sm">
        {requesterLine(request, meId, format(request.createdAt))}
      </p>
      {request.decisions.length === 0 ? null : (
        <ul className="flex flex-col gap-1 text-muted-foreground text-sm">
          {request.decisions.map((d) => (
            <li key={`${d.userId}|${d.createdAt}`}>
              {decisionLabel(d.decision)} · {format(d.createdAt)}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

import { Button, cn } from '@kronaut/ui';
import { Link } from '@tanstack/react-router';
import { type ReactNode, useEffect, useRef } from 'react';
import { useWallFormat } from '../../../base/locale/format.ts';
import { m } from '../../../base/locale/i18n.ts';
import { Icon } from '../../../base/ui/icon.tsx';
import { m as postText } from '../../../i18n/post.ts';
import { DuplicateConfirm } from '../../../records/posts/duplicate-confirm.tsx';
import type { Post } from '../../../records/posts/queries.ts';
import { useScheduleApproved } from '../../../views/approvals/follow-up.tsx';
import { boundSlot } from '../../../views/approvals/summary.tsx';
import type { Decided, DecidedRow, DecidedStatus, Decisions } from './decisions.ts';

export function decidedText({ decision, text }: Pick<Decided, 'decision' | 'text'>): string {
  if (decision === 'approve') return postText.decided_approve({ text });
  return decision === 'reject'
    ? postText.decided_reject({ text })
    : postText.decided_changes({ text });
}

export function statusText(status: DecidedStatus): string | null {
  if (status === 'unscheduled') return postText.decided_unscheduled();
  if (status === 'series') return postText.decided_series();
  return status === 'waits' ? postText.decided_waits() : null;
}

function useScheduledText() {
  const wall = useWallFormat();
  return ({ scheduleLocal, scheduleTz }: Post) =>
    scheduleLocal === null || scheduleTz === null
      ? postText.post_schedule_asap()
      : postText.post_schedule_at_tz({ when: wall(scheduleLocal), tz: scheduleTz });
}

function Mark({ decision, status }: { decision: Decided['decision']; status: DecidedStatus }) {
  const look = 'mt-0.5 size-4';
  if (status !== null && status !== 'scheduled') {
    return (
      <Icon className={cn(look, 'text-waiting')}>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </Icon>
    );
  }
  return decision === 'approve' ? (
    <Icon className={cn(look, 'text-approved')}>
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </Icon>
  ) : (
    <Icon className={cn(look, 'text-muted-foreground')}>
      <path d="M9 14 4 9l5-5M4 9h9a7 7 0 0 1 0 14" />
    </Icon>
  );
}

interface ScheduleProps {
  readonly target: Parameters<typeof useScheduleApproved>[0];
  readonly slot: Parameters<typeof useScheduleApproved>[1];
  readonly children: ReactNode;
  onScheduled(): void;
}

const ACTIONS = 'flex flex-wrap items-center gap-x-4 gap-y-2 max-sm:pl-6.5';

function ScheduleHere({ target, slot, children, onScheduled }: ScheduleProps) {
  const { pending, error, schedule, risk } = useScheduleApproved(target, slot, onScheduled);
  if (risk !== null) {
    return (
      <div className="basis-full">
        <DuplicateConfirm pending={pending} {...risk} />
      </div>
    );
  }
  return (
    <>
      <div className={ACTIONS}>
        <Button type="button" size="sm" disabled={pending} onClick={schedule}>
          {m.approval_schedule_approved()}
        </Button>
        {children}
      </div>
      {error === null ? null : (
        <p role="alert" className="basis-full pl-6.5 text-destructive">
          {error}
        </p>
      )}
    </>
  );
}

interface PlaceProps {
  readonly workspaceId: string;
  readonly postId: string;
  readonly canSchedule: boolean;
}

interface RowProps extends PlaceProps {
  readonly row: DecidedRow;
  onScheduled(decided: Decided): void;
}

// Right after an approve whose refresh failed, the cached post still says open.
const COUNTS: ReadonlySet<string> = new Set(['approved', 'open']);

const LINK = 'shrink-0 font-medium underline underline-offset-4';

function Actions({ row, workspaceId, postId, canSchedule, onScheduled }: RowProps) {
  const { decided, post, status } = row;
  const params = { postId: decided.postId };
  const show =
    decided.postId === postId ? null : (
      <Link to="/posts/$postId" params={params} className={LINK}>
        {postText.decided_open()}
      </Link>
    );
  const approval = post?.approval ?? null;
  const counts = approval?.requestId === decided.request.id && COUNTS.has(approval.state);
  if (post !== undefined && status === 'unscheduled' && counts && canSchedule) {
    const slot = boundSlot(decided.request);
    const target = { scope: { workspaceId, postId: decided.postId }, version: post.version };
    return slot === null ? (
      <div className={ACTIONS}>
        <Link to="/posts/$postId" params={params} hash="approval" className={LINK}>
          {postText.decided_pick_time()}
        </Link>
      </div>
    ) : (
      <ScheduleHere target={target} slot={slot} onScheduled={() => onScheduled(decided)}>
        {show}
      </ScheduleHere>
    );
  }
  return show === null ? null : <div className={ACTIONS}>{show}</div>;
}

function Row(props: RowProps) {
  const { decided, post, status } = props.row;
  const ref = useRef<HTMLDivElement>(null);
  const scheduledText = useScheduledText();
  useEffect(() => {
    if (decided.scheduledHere === true) ref.current?.focus();
  }, [decided.scheduledHere]);
  const said = decidedText(decided);
  const next =
    status === 'scheduled' && post !== undefined ? scheduledText(post) : statusText(status);
  const done =
    decided.allDone && decided.shownOn === props.postId ? postText.queue_all_done() : null;
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2.5 px-5 py-3 text-sm lg:px-6">
      <div className="flex min-w-[min(100%,17rem)] flex-1 items-start gap-2.5">
        <Mark decision={decided.decision} status={status} />
        <div ref={ref} tabIndex={-1} className="min-w-0 flex-1 break-words outline-none">
          <p>{next === null && done !== null ? `${said} ${done}` : said}</p>
          {next === null ? null : <p className="font-medium">{next}</p>}
          {next === null || done === null ? null : <p className="text-muted-foreground">{done}</p>}
        </div>
      </div>
      <Actions {...props} />
    </div>
  );
}

export function DecidedNotices({
  decisions,
  ...place
}: PlaceProps & { readonly decisions: Decisions }) {
  const [top, ...rest] = decisions.rows;
  if (top === undefined) return null;
  const open = rest.filter(({ status }) => status === 'unscheduled');
  const row = (item: DecidedRow) => (
    <Row {...place} key={item.decided.postId} row={item} onScheduled={decisions.scheduled} />
  );
  return (
    <div className="border-b">
      <div role="status">{row(top)}</div>
      {open.length === 0 ? null : (
        <details className="border-t">
          <summary className="cursor-pointer px-5 py-2.5 font-medium text-sm lg:px-6">
            {postText.decided_more({ count: open.length })}
          </summary>
          <div className="max-h-[30svh] divide-y overflow-y-auto border-t">{open.map(row)}</div>
        </details>
      )}
    </div>
  );
}

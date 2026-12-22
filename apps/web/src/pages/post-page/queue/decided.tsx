import { cn } from '@kronaut/ui';
import { Link } from '@tanstack/react-router';
import { Icon } from '../../../base/ui/icon.tsx';
import { m } from '../../../i18n/post.ts';
import type { Decided } from './next.ts';

export function decidedText({ decision, text }: Decided): string {
  if (decision === 'approve') return m.decided_approve({ text });
  return decision === 'reject' ? m.decided_reject({ text }) : m.decided_changes({ text });
}

export function DecidedNotice({
  decided,
  postId,
}: {
  readonly decided: Decided;
  readonly postId: string;
}) {
  const approved = decided.decision === 'approve';
  return (
    <div
      role="status"
      className="flex min-w-0 items-center gap-2.5 border-b px-5 py-3 text-sm lg:px-6"
    >
      <Icon className={cn('size-4', approved ? 'text-approved' : 'text-muted-foreground')}>
        {approved ? (
          <path d="m5 12.5 4.5 4.5L19 7.5" />
        ) : (
          <path d="M9 14 4 9l5-5M4 9h9a7 7 0 0 1 0 14" />
        )}
      </Icon>
      <p className="min-w-0 flex-1 truncate">
        {decidedText(decided)}
        {decided.postId === postId ? ` ${m.queue_all_done()}` : null}
      </p>
      {decided.postId === postId ? null : (
        <Link
          to="/posts/$postId"
          params={{ postId: decided.postId }}
          className="shrink-0 font-medium underline underline-offset-4"
        >
          {m.decided_open()}
        </Link>
      )}
    </div>
  );
}

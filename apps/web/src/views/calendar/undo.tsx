import { buttonVariants, cn } from '@kronaut/ui';
import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import { useApiClient } from '../../base/api/client.ts';
import { m } from '../../base/locale/i18n.ts';
import { providerUi } from '../../base/providers/ui.ts';
import { m as calendarText } from '../../i18n/calendar.ts';
import { type Channel, channelsQuery } from '../../records/channels/queries.ts';
import { useRevokeStanding } from '../../records/standing-approvals/writes.ts';
import type { Moved } from './move.ts';

const UNDO_MS = 8000;

export interface UndoNoticeProps {
  readonly workspaceId: string;
  readonly moved: Moved | null;
  readonly when: string;
  onUndo(moved: Moved): void;
  onDismiss(): void;
}

export function UndoNotice({ workspaceId, moved, when, onUndo, onDismiss }: UndoNoticeProps) {
  const client = useApiClient();
  const channels = useQuery(channelsQuery(client, workspaceId)).data;
  const revoke = useRevokeStanding(workspaceId);
  useEffect(() => {
    if (moved === null) return;
    const timer = setTimeout(onDismiss, UNDO_MS);
    return () => clearTimeout(timer);
  }, [moved, onDismiss]);
  return (
    <section
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-50 md:bottom-0 flex flex-col items-center gap-2 p-4 sm:items-end"
    >
      {moved === null ? null : (
        <div
          role="status"
          className="pointer-events-auto flex w-full max-w-sm flex-wrap items-center gap-3 rounded-lg border bg-popover p-4 text-popover-foreground text-sm shadow-lg"
        >
          <div className={moved.covered.length === 0 ? 'flex-1' : 'basis-full'}>
            <p>{calendarText.calendar_moved({ when })}</p>
            {moved.covered.length === 0 ? null : <p>{calendarText.calendar_moved_standing()}</p>}
          </div>
          <button
            type="button"
            className={buttonVariants({ variant: 'outline', size: 'sm' })}
            onClick={() => {
              onDismiss();
              onUndo(moved);
            }}
          >
            {calendarText.calendar_undo()}
          </button>
          <RevokeButtons
            moved={moved}
            channels={channels}
            onRevoke={(standingApprovalId) => {
              onDismiss();
              revoke.mutate(standingApprovalId);
            }}
          />
          <button
            type="button"
            className="rounded-sm text-muted-foreground text-xs hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
            onClick={onDismiss}
          >
            {m.dismiss()}
          </button>
        </div>
      )}
    </section>
  );
}

function channelName(moved: Moved, channels: readonly Channel[] | undefined, accountId: string) {
  const channel = channels?.find((c) => c.id === accountId);
  if (channel !== undefined) return channel.displayName;
  const destination = moved.post.destinations.find((d) => d.accountId === accountId);
  return providerUi(destination?.provider ?? '').name();
}

function RevokeButtons({
  moved,
  channels,
  onRevoke,
}: {
  readonly moved: Moved;
  readonly channels: readonly Channel[] | undefined;
  onRevoke(standingApprovalId: string): void;
}) {
  return moved.covered.map(({ standingApprovalId, accountId }) => (
    <button
      key={standingApprovalId}
      type="button"
      className={cn(
        buttonVariants({ variant: 'outline', size: 'sm' }),
        'wrap-anywhere h-auto min-h-8 max-w-full whitespace-normal py-1.5 text-left',
      )}
      onClick={() => onRevoke(standingApprovalId)}
    >
      {moved.covered.length > 1
        ? m.standing_revoke_named({ channel: channelName(moved, channels, accountId) })
        : m.standing_revoke()}
    </button>
  ));
}

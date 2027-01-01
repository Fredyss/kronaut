import { destinationsStopCover } from '@kronaut/sdk';
import { Button, ConfirmDialog } from '@kronaut/ui';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useKeyedWrite } from '../../../base/api/keyed-write.ts';
import { m } from '../../../i18n/post.ts';
import { reasonLabel } from '../../../lists/inbox/reasons.ts';
import { type Destination, postKey, postsKey } from '../../../records/posts/queries.ts';

type Result = NonNullable<Destination['coverResult']>;

const WAITS = {
  processing: m.cover_result_waits_processing,
  network: m.cover_result_waits_network,
  quota: m.cover_result_waits_quota,
  unclear: m.cover_result_waits_unclear,
  channel: m.cover_result_waits_channel,
  app: m.cover_result_waits_app,
} as const;

type Phase = 'trying' | 'stopping' | 'over' | 'ended';

// The server records the end at its next look, and while publishing is paused it doesn't look.
function useOver(until: string): boolean {
  const end = Date.parse(until);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setTimeout(() => setNow(Date.now()), Math.max(end - Date.now(), 0) + 1);
    return () => clearTimeout(timer);
  }, [end]);
  return now >= end;
}

function phaseOf({ state, stopping }: Result, over: boolean): Phase {
  if (state !== 'waiting') return 'ended';
  if (stopping) return 'stopping';
  return over ? 'over' : 'trying';
}

const WAITING_LINES = {
  trying: m.cover_result_waiting,
  stopping: m.cover_result_stopping,
  over: m.cover_result_over,
} as const;

function endLine({ state, maybeSet }: Result): string | null {
  switch (state) {
    case 'waiting':
      return null;
    case 'set':
      return m.cover_result_set();
    case 'not_set':
      return m.cover_result_not_set();
    case 'unclear':
      return m.cover_result_unclear();
    case 'stopped':
      return maybeSet ? m.cover_result_stopped_unclear() : m.cover_result_stopped();
  }
}

function whyOf({ state, reason, waitsFor }: Result, phase: Phase): string | null {
  if (phase !== 'ended') return phase === 'trying' && waitsFor !== null ? WAITS[waitsFor]() : null;
  return state === 'stopped' || reason === null ? null : reasonLabel(`cover_${reason}`);
}

interface StopProps {
  readonly workspaceId: string;
  readonly postId: string;
  readonly destinationId: string;
}

export function useStopCover({ workspaceId, postId, destinationId }: StopProps) {
  const queryClient = useQueryClient();
  return useKeyedWrite(
    {
      kind: 'create',
      request: () => ({ path: { workspaceId, postId, destinationId } }),
      route: (client, keyed) => destinationsStopCover({ client, ...keyed }),
    },
    {
      refresh: () => [postsKey(workspaceId)],
      done: (post) => queryClient.setQueryData(postKey(workspaceId, postId), post),
      report: 'toast',
    },
  );
}

export function StopCover(props: StopProps) {
  const stop = useStopCover(props);
  const [asking, setAsking] = useState(false);
  return (
    <>
      <div>
        <Button type="button" size="sm" variant="outline" onClick={() => setAsking(true)}>
          {m.cover_result_stop()}
        </Button>
      </div>
      {asking ? (
        <ConfirmDialog
          title={m.cover_result_stop_title()}
          body={m.cover_result_stop_body()}
          keepLabel={m.cover_result_stop_keep()}
          confirmLabel={m.cover_result_stop()}
          pending={stop.isPending}
          onCancel={() => setAsking(false)}
          onConfirm={() => stop.mutate(undefined, { onSettled: () => setAsking(false) })}
        />
      ) : null}
    </>
  );
}

interface CoverLineProps {
  readonly result: Result;
  format(iso: string): string;
}

export function CoverLine({ result, format }: CoverLineProps) {
  const phase = phaseOf(result, useOver(result.until));
  const line =
    phase === 'ended' ? endLine(result) : WAITING_LINES[phase]({ when: format(result.until) });
  const why = whyOf(result, phase);
  const wrong = result.state === 'not_set' || result.state === 'unclear';
  return (
    <div className="flex flex-col gap-0.5 text-sm">
      <p className={wrong ? 'text-foreground' : 'text-muted-foreground'}>
        <span className="font-medium">{m.cover_result_title()}: </span>
        {line}
      </p>
      {why === null ? null : <p className="text-muted-foreground">{why}</p>}
    </div>
  );
}

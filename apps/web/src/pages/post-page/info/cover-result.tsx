import { destinationsStopCover } from '@kronaut/sdk';
import { Button, ConfirmDialog } from '@kronaut/ui';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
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

function lineOf({ state, stopping, maybeSet, until }: Result, format: (iso: string) => string) {
  switch (state) {
    case 'waiting':
      return stopping ? m.cover_result_stopping() : m.cover_result_waiting({ when: format(until) });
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

function whyOf({ state, reason, waitsFor }: Result): string | null {
  if (state === 'waiting') return waitsFor === null ? null : WAITS[waitsFor]();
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
  const why = whyOf(result);
  const wrong = result.state === 'not_set' || result.state === 'unclear';
  return (
    <div className="flex flex-col gap-0.5 text-sm">
      <p className={wrong ? 'text-foreground' : 'text-muted-foreground'}>
        <span className="font-medium">{m.cover_result_title()}: </span>
        {lineOf(result, format)}
      </p>
      {why === null ? null : <p className="text-muted-foreground">{why}</p>}
    </div>
  );
}

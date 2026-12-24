import { destinationsCancel } from '@kronaut/sdk';
import { Button, ConfirmDialog } from '@kronaut/ui';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useKeyedWrite } from '../../../base/api/keyed-write.ts';
import { m } from '../../../i18n/post.ts';
import { type Destination, type Post, postKey, postsKey } from '../../../records/posts/queries.ts';

interface CancelRestProps {
  readonly workspaceId: string;
  readonly postId: string;
  readonly destination: Pick<Destination, 'id' | 'version'>;
}

type Stop = 'rest' | 'channel';

const NOT_SENT: ReadonlySet<Destination['state']> = new Set(['scheduled', 'retry_wait']);

export function stopOf(post: Post, { state, publishedAt, nextPartAt }: Destination): Stop | null {
  if (nextPartAt != null) return 'rest';
  const liveElsewhere = post.destinations.some((other) => other.publishedAt !== null);
  return publishedAt === null && NOT_SENT.has(state) && liveElsewhere ? 'channel' : null;
}

const TEXTS = {
  rest: { label: m.rest_cancel, title: m.rest_cancel_title, body: m.rest_cancel_body },
  channel: { label: m.channel_cancel, title: m.channel_cancel_title, body: m.channel_cancel_body },
} as const;

export function useCancelRest({ workspaceId, postId, destination }: CancelRestProps) {
  const queryClient = useQueryClient();
  return useKeyedWrite(
    {
      kind: 'create',
      request: () => ({
        path: { workspaceId, postId, destinationId: destination.id },
        body: { expectedVersion: destination.version },
      }),
      route: (client, keyed) => destinationsCancel({ client, ...keyed }),
    },
    {
      refresh: () => [postsKey(workspaceId)],
      done: (post) => queryClient.setQueryData(postKey(workspaceId, postId), post),
      report: 'toast',
    },
  );
}

export function CancelRest({ stop, ...props }: CancelRestProps & { readonly stop: Stop }) {
  const texts = TEXTS[stop];
  const cancel = useCancelRest(props);
  const [asking, setAsking] = useState(false);
  return (
    <>
      <div>
        <Button type="button" size="sm" variant="outline" onClick={() => setAsking(true)}>
          {texts.label()}
        </Button>
      </div>
      {asking ? (
        <ConfirmDialog
          title={texts.title()}
          body={texts.body()}
          keepLabel={m.rest_cancel_keep()}
          confirmLabel={texts.label()}
          tone="destructive"
          pending={cancel.isPending}
          onCancel={() => setAsking(false)}
          onConfirm={() => cancel.mutate(undefined, { onSettled: () => setAsking(false) })}
        />
      ) : null}
    </>
  );
}

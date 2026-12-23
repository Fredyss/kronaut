import { destinationsCancel } from '@kronaut/sdk';
import { Button, ConfirmDialog } from '@kronaut/ui';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useKeyedWrite } from '../../../base/api/keyed-write.ts';
import { m } from '../../../i18n/post.ts';
import { type Destination, postKey, postsKey } from '../../../records/posts/queries.ts';

interface CancelRestProps {
  readonly workspaceId: string;
  readonly postId: string;
  readonly destination: Pick<Destination, 'id' | 'version'>;
}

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

export function CancelRest(props: CancelRestProps) {
  const cancel = useCancelRest(props);
  const [asking, setAsking] = useState(false);
  return (
    <>
      <div>
        <Button type="button" size="sm" variant="outline" onClick={() => setAsking(true)}>
          {m.rest_cancel()}
        </Button>
      </div>
      {asking ? (
        <ConfirmDialog
          title={m.rest_cancel_title()}
          body={m.rest_cancel_body()}
          keepLabel={m.rest_cancel_keep()}
          confirmLabel={m.rest_cancel()}
          tone="destructive"
          pending={cancel.isPending}
          onCancel={() => setAsking(false)}
          onConfirm={() => cancel.mutate(undefined, { onSettled: () => setAsking(false) })}
        />
      ) : null}
    </>
  );
}

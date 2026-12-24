import { postsDelete } from '@kronaut/sdk';
import { Button, Modal, toast } from '@kronaut/ui';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useId } from 'react';
import { useApiClient } from '../../base/api/client.ts';
import { errorCode, errorStatus } from '../../base/api/errors.ts';
import { useWriteKey } from '../../base/api/write-key.ts';
import { apiErrorMessage } from '../../base/locale/api-errors.ts';
import { m } from '../../base/locale/i18n.ts';
import { postKey, postsKey } from '../../records/posts/queries.ts';

export interface DeleteTarget {
  readonly id: string;
  readonly destinations: readonly {
    readonly state: string;
    readonly publishedAt: string | null;
  }[];
}

export interface DeleteDialogProps {
  readonly workspaceId: string;
  readonly post: DeleteTarget;
  onClose(): void;
  onDeleted(): void;
}

function deleteProblem(error: unknown): string {
  const code = errorCode(error);
  if (code === 'destination_live') return m.post_delete_live();
  return code === 'forbidden' ? m.post_delete_forbidden() : apiErrorMessage(code);
}

export function useDelete(workspaceId: string, postId: string, onDeleted: () => void) {
  const client = useApiClient();
  const queryClient = useQueryClient();
  const key = useWriteKey('delete');
  return useMutation({
    mutationFn: async () => {
      const path = { workspaceId, postId };
      await key.send({ path }, (keyed) => postsDelete({ client, ...keyed }));
    },
    onError: (error) => {
      key.failed(error);
    },
    onSuccess: () => {
      key.done();
      queryClient.removeQueries({ queryKey: postKey(workspaceId, postId) });
      toast(m.post_deleted());
      onDeleted();
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: postsKey(workspaceId) }),
  });
}

export function DeleteDialog({ workspaceId, post, onClose, onDeleted }: DeleteDialogProps) {
  const titleId = useId();
  const bodyId = useId();
  const remove = useDelete(workspaceId, post.id, onDeleted);
  const failed = remove.error !== null && errorStatus(remove.error) !== 401;
  const live = post.destinations.filter((d) => d.publishedAt !== null).length;
  const maybe = post.destinations.filter(
    (d) => d.publishedAt === null && d.state === 'unconfirmed',
  ).length;
  return (
    <Modal labelledBy={titleId} describedBy={bodyId} onCancel={onClose}>
      <div className="flex flex-col gap-4">
        <h2 id={titleId} className="font-medium text-lg">
          {m.post_delete_title()}
        </h2>
        <div id={bodyId} className="flex flex-col gap-2 text-muted-foreground text-sm">
          <p>{m.post_delete_body()}</p>
          {live === 0 ? null : <p>{m.post_delete_published({ count: live })}</p>}
          {maybe === 0 ? null : <p>{m.post_delete_unconfirmed({ count: maybe })}</p>}
        </div>
        {failed ? (
          <p role="alert" className="text-destructive text-sm">
            {deleteProblem(remove.error)}
          </p>
        ) : null}
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="ghost" onClick={onClose}>
            {m.post_delete_keep()}
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={remove.isPending}
            onClick={() => remove.mutate()}
          >
            {m.post_delete_confirm()}
          </Button>
        </div>
      </div>
    </Modal>
  );
}

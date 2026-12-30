import { workspacesDelete } from '@kronaut/sdk';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useApiClient } from '../../base/api/client.ts';
import { ME_KEY } from '../../base/api/me.ts';
import { type Says, stepOf } from '../../base/api/write-failure.ts';
import { m as workspaceText } from '../../i18n/workspace.ts';

const DELETE_SAYS: Says = {
  codes: {
    unprocessable: () => workspaceText.workspace_deletion_wrong_name(),
    conflict: () => workspaceText.workspace_deletion_exporting(),
  },
};

export function useDeleteWorkspace(
  workspaceId: string,
  onClosed: (deleteAfter: string) => Promise<void>,
) {
  const client = useApiClient();
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: async (name: string) =>
      (await workspacesDelete({ client, path: { workspaceId }, body: { name } })).data,
    onSuccess: ({ deleteAfter }) => onClosed(deleteAfter),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ME_KEY }),
  });
  return { ...mutation, ...stepOf(mutation.error, DELETE_SAYS) };
}

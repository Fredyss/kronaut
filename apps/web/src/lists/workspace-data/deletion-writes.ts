import {
  type WorkspacesUndoDeletionResponse,
  workspacesDelete,
  workspacesUndoDeletion,
} from '@kronaut/sdk';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useApiClient } from '../../base/api/client.ts';
import { ME_KEY } from '../../base/api/me.ts';
import { failureOf, type Says } from '../../base/api/write-failure.ts';
import { m as workspaceText } from '../../i18n/workspace.ts';

export type Undone = WorkspacesUndoDeletionResponse;

const DELETE_SAYS: Says = {
  codes: {
    unprocessable: () => workspaceText.workspace_deletion_wrong_name(),
    conflict: () => workspaceText.workspace_deletion_exporting(),
  },
};

const UNDO_SAYS: Says = {
  codes: {
    conflict: () => workspaceText.workspace_closed_too_late(),
    not_found: () => workspaceText.workspace_closed_not_found(),
  },
};

interface Step {
  readonly problem: string | null;
  readonly asksPassword: boolean;
}

function stepOf(error: unknown, says: Says): Step {
  const failure = error === null ? null : failureOf(error, says);
  if (failure === null || failure.class === 'reauth') return { problem: null, asksPassword: false };
  if (failure.class === 'step-up') return { problem: null, asksPassword: true };
  return { problem: failure.text, asksPassword: false };
}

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

export function useUndoDeletion(closedWorkspaceId: string, onUndone: (undone: Undone) => void) {
  const client = useApiClient();
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: async () =>
      (await workspacesUndoDeletion({ client, path: { closedWorkspaceId } })).data,
    onSuccess: onUndone,
    onSettled: () => queryClient.invalidateQueries(),
  });
  return { ...mutation, ...stepOf(mutation.error, UNDO_SAYS) };
}

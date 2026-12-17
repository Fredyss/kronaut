import { savedTextsCreate, savedTextsDelete, savedTextsUpdate } from '@kronaut/sdk';
import { toast } from '@kronaut/ui';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useApiClient } from '../../base/api/client.ts';
import { errorStatus } from '../../base/api/errors.ts';
import { useWriteKey } from '../../base/api/write-key.ts';
import { m as settingsText } from '../../i18n/settings.ts';
import { channelsKey } from '../../records/channels/queries.ts';
import { savedTextError } from './error.ts';
import { savedTextsKey } from './saved-texts.ts';

export interface SavedTextBody {
  readonly name: string;
  readonly doc: { readonly [key: string]: unknown };
}

function reportFailure(error: unknown): void {
  if (errorStatus(error) !== 401) toast(savedTextError(error), 'destructive');
}

function useInvalidate(workspaceId: string) {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: savedTextsKey(workspaceId) }),
      queryClient.invalidateQueries({ queryKey: channelsKey(workspaceId) }),
    ]);
}

export function useCreateSavedText(workspaceId: string, onDone: () => void) {
  const client = useApiClient();
  const settled = useInvalidate(workspaceId);
  const key = useWriteKey('create');
  return useMutation({
    mutationFn: async (body: SavedTextBody) => {
      await key.send({ path: { workspaceId }, body }, (keyed) =>
        savedTextsCreate({ client, ...keyed }),
      );
    },
    onSuccess: () => {
      key.done();
      toast(settingsText.settings_saved_text_saved());
      onDone();
    },
    onError: (error) => {
      key.failed(error);
      reportFailure(error);
    },
    onSettled: settled,
  });
}

export function useSavedTextWrites(
  workspaceId: string,
  savedTextId: string,
  onDeleted: () => void,
) {
  const client = useApiClient();
  const settled = useInvalidate(workspaceId);
  const path = { workspaceId, savedTextId };
  const updateKey = useWriteKey('replace');
  const removeKey = useWriteKey('delete');
  const update = useMutation({
    mutationFn: async (body: SavedTextBody) => {
      await updateKey.send({ path, body }, (keyed) => savedTextsUpdate({ client, ...keyed }));
    },
    onSuccess: () => {
      updateKey.done();
      toast(settingsText.settings_saved_text_saved());
    },
    onError: (error) => {
      updateKey.failed(error);
      reportFailure(error);
    },
    onSettled: settled,
  });
  const remove = useMutation({
    mutationFn: async () => {
      await removeKey.send({ path }, (keyed) => savedTextsDelete({ client, ...keyed }));
    },
    onSuccess: () => {
      removeKey.done();
      toast(settingsText.settings_saved_text_deleted());
      onDeleted();
    },
    onError: (error) => {
      removeKey.failed(error);
      reportFailure(error);
    },
    onSettled: settled,
  });
  return { update, remove };
}

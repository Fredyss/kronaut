import { savedTextsCreate, savedTextsDelete, savedTextsUpdate } from '@kronaut/sdk';
import { toast } from '@kronaut/ui';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useApiClient } from '../../base/api/client.ts';
import { errorStatus } from '../../base/api/errors.ts';
import { idempotency, keyFor } from '../../base/api/idempotency.ts';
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
  const key = useWriteKey();
  return useMutation({
    mutationFn: async (body: SavedTextBody) => {
      const headers = key.headers(JSON.stringify(body));
      await savedTextsCreate({ client, path: { workspaceId }, body, headers });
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
  const update = useMutation({
    mutationFn: async (body: SavedTextBody) => {
      const headers = idempotency(keyFor(null, savedTextId));
      await savedTextsUpdate({ client, path, body, headers });
    },
    onSuccess: () => toast(settingsText.settings_saved_text_saved()),
    onError: reportFailure,
    onSettled: settled,
  });
  const remove = useMutation({
    mutationFn: async () => {
      const headers = idempotency(keyFor(null, savedTextId));
      await savedTextsDelete({ client, path, headers });
    },
    onSuccess: () => {
      toast(settingsText.settings_saved_text_deleted());
      onDeleted();
    },
    onError: reportFailure,
    onSettled: settled,
  });
  return { update, remove };
}

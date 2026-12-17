import { toast } from '@kronaut/ui';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useApiClient } from '../../base/api/client.ts';
import { errorCode, errorStatus } from '../../base/api/errors.ts';
import { useWriteKey } from '../../base/api/write-key.ts';
import { apiErrorMessage } from '../../base/locale/api-errors.ts';
import { m as mediaText } from '../../i18n/media.ts';
import { clearAiLabel, deleteAsset, libraryKey, saveAltText } from './queries.ts';

function failure(error: unknown): string | null {
  if (errorStatus(error) === 401) return null;
  const code = errorCode(error);
  return code === 'media_in_use' ? mediaText.media_in_use_error() : apiErrorMessage(code);
}

export function useAssetActions(workspaceId: string, mediaId: string, onDeleted: () => void) {
  const client = useApiClient();
  const queryClient = useQueryClient();
  const ref = { client, workspaceId, mediaId };
  const altKey = useWriteKey('replace');
  const clearKey = useWriteKey('replace');
  const removeKey = useWriteKey('delete');
  const refresh = () => queryClient.invalidateQueries({ queryKey: libraryKey(workspaceId) });
  const onError = (error: unknown) => {
    const text = failure(error);
    if (text !== null) toast(text, 'destructive');
  };
  const alt = useMutation({
    mutationFn: (altText: string) => saveAltText(ref, altKey, altText),
    onSuccess: async () => {
      altKey.done();
      toast(mediaText.media_alt_saved());
      await refresh();
    },
    onError: (error) => {
      altKey.failed(error);
      onError(error);
    },
  });
  const clearAi = useMutation({
    mutationFn: () => clearAiLabel(ref, clearKey),
    onSuccess: async () => {
      clearKey.done();
      toast(mediaText.media_ai_removed());
      await refresh();
    },
    onError: (error) => {
      clearKey.failed(error);
      if (errorCode(error) !== 'conflict') onError(error);
    },
  });
  const remove = useMutation({
    mutationFn: () => deleteAsset(ref, removeKey),
    onSuccess: async () => {
      removeKey.done();
      toast(mediaText.media_deleted());
      onDeleted();
      await refresh();
    },
    onError: (error) => {
      removeKey.failed(error);
      onError(error);
    },
  });
  return { alt, clearAi, remove };
}

export type AssetActions = ReturnType<typeof useAssetActions>;

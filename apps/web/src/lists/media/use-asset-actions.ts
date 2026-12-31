import { toast } from '@kronaut/ui';
import { useIsMutating, useMutation, useQueryClient } from '@tanstack/react-query';
import { useApiClient } from '../../base/api/client.ts';
import { errorCode, errorStatus } from '../../base/api/errors.ts';
import { useWriteKey } from '../../base/api/write-key.ts';
import { apiErrorMessage } from '../../base/locale/api-errors.ts';
import { m as mediaText } from '../../i18n/media.ts';
import { libraryKey, libraryLists } from '../../records/media/library.ts';
import { clearAiLabel, deleteAsset, putSaved, type SavedFields, saveAltText } from './queries.ts';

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
  const refresh = async (saved?: SavedFields) => {
    // The invalidation leaves a first read of a list running, and one that began before the change would bring the old state.
    await queryClient.cancelQueries({ queryKey: libraryLists(workspaceId) });
    // The next read of the list can leave the asset out, and the panel goes on with what it showed last.
    if (saved !== undefined) putSaved(queryClient, ref, saved);
    await queryClient.invalidateQueries({ queryKey: libraryKey(workspaceId) });
  };
  const onError = (error: unknown) => {
    const text = failure(error);
    if (text !== null) toast(text, 'destructive');
  };
  const altMutation = ['media-alt-text', workspaceId, mediaId];
  const savingAlt = useIsMutating({ mutationKey: altMutation }) > 0;
  const alt = useMutation({
    mutationKey: altMutation,
    mutationFn: (altText: string) => saveAltText(ref, altKey, altText),
    onSuccess: () => {
      altKey.done();
      toast(mediaText.media_alt_saved());
    },
    onError: (error) => {
      altKey.failed(error);
      onError(error);
    },
    onSettled: (saved) => refresh(saved && { altText: saved.altText }),
  });
  const clearAi = useMutation({
    mutationFn: () => clearAiLabel(ref, clearKey),
    onSuccess: () => {
      clearKey.done();
      toast(mediaText.media_ai_removed());
    },
    onError: (error) => {
      clearKey.failed(error);
      if (errorCode(error) !== 'conflict') onError(error);
    },
    onSettled: (saved) => refresh(saved && { aiGenerated: saved.aiGenerated }),
  });
  const remove = useMutation({
    mutationFn: () => deleteAsset(ref, removeKey),
    onSuccess: () => {
      removeKey.done();
      toast(mediaText.media_deleted());
      onDeleted();
    },
    onError: (error) => {
      removeKey.failed(error);
      onError(error);
    },
    onSettled: () => refresh(),
  });
  return { alt, savingAlt, clearAi, remove };
}

export type AssetActions = ReturnType<typeof useAssetActions>;

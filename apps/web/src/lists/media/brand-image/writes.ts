import {
  type BrandImagesMakeResponse,
  brandImagesGet,
  brandImagesMake,
  type Client,
  type MediaUploadData,
  mediaUpload,
} from '@kronaut/sdk';
import { toast } from '@kronaut/ui';
import { queryOptions } from '@tanstack/react-query';
import { useKeyedWrite } from '../../../base/api/keyed-write.ts';
import { freshPatience, whenFree } from '../../../base/api/when-free.ts';
import { useWhileOpen } from '../../../base/api/while-open.ts';
import type { Says } from '../../../base/api/write-failure.ts';
import { m as mediaText } from '../../../i18n/media.ts';
import { previewKey } from '../../../records/brands/style/preview.ts';
import { libraryKey } from '../../../records/media/library.ts';
import type { ImageBody } from './draft.ts';

const PHOTO_SAYS: Says = {
  codes: {
    unsupported_media_type: () => mediaText.media_brand_photo_type(),
    payload_too_large: () => mediaText.media_brand_photo_size(),
  },
};

export function noteQuery(client: Client, workspaceId: string, mediaId: string | null) {
  return queryOptions({
    queryKey: [...libraryKey(workspaceId), 'brand-image', mediaId],
    queryFn: async () => {
      if (mediaId === null) return null;
      return (await brandImagesGet({ client, path: { workspaceId, mediaId } })).data;
    },
  });
}

export function useMakeImage(workspaceId: string, onMade: (made: BrandImagesMakeResponse) => void) {
  const whileOpen = useWhileOpen();
  return useKeyedWrite(
    {
      kind: 'create',
      request: (body: ImageBody) => ({ path: { workspaceId }, body }),
      route: (client, keyed) =>
        whenFree(freshPatience(), () => brandImagesMake({ client, ...keyed }), whileOpen()),
    },
    {
      refresh: () => [libraryKey(workspaceId)],
      done: (asset) => {
        toast(mediaText.media_brand_made());
        if (!whileOpen().aborted) onMade(asset);
      },
      report: 'inline',
    },
  );
}

export function useUploadPhoto(workspaceId: string, onUploaded: (mediaId: string) => void) {
  const whileOpen = useWhileOpen();
  return useKeyedWrite(
    {
      kind: 'create',
      request: (body: MediaUploadData['body']) => ({ path: { workspaceId }, body }),
      route: (client, keyed) =>
        whenFree(freshPatience(), () => mediaUpload({ client, ...keyed }), whileOpen()),
    },
    {
      // The same file can have put a damaged photo right, which changes no preview by its id.
      refresh: () => [libraryKey(workspaceId), previewKey(workspaceId)],
      done: (asset) => onUploaded(asset.id),
      report: 'inline',
      says: PHOTO_SAYS,
    },
  );
}

import { useQuery } from '@tanstack/react-query';
import { getRouteApi } from '@tanstack/react-router';
import { useEffect } from 'react';
import { useApiClient } from '../../base/api/client.ts';
import { errorCode } from '../../base/api/errors.ts';
import { apiErrorMessage } from '../../base/locale/api-errors.ts';
import { linkedQuery, type OpenAsset } from './queries.ts';

const route = getRouteApi('/app/media');

// The video a link names can be far down the list, so it is read by itself. The link opens it once: the address loses
// its name then, and a reload doesn't open the panel again.
export function useLinkedVideo(
  workspaceId: string,
  onOpen: (asset: OpenAsset) => void,
): string | null {
  const client = useApiClient();
  const { video } = route.useSearch();
  const navigate = route.useNavigate();
  const enabled = video !== undefined;
  const linked = useQuery({ ...linkedQuery(client, workspaceId, video ?? ''), enabled });
  const asset = enabled ? linked.data : undefined;
  useEffect(() => {
    if (asset === undefined) return;
    onOpen(asset);
    void navigate({ search: {}, replace: true });
  }, [asset, onOpen, navigate]);
  return enabled && linked.isError ? apiErrorMessage(errorCode(linked.error)) : null;
}

import { type Client, type MediaGetResponse, mediaDownload } from '@kronaut/sdk';
import { Button, cn, toast } from '@kronaut/ui';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useApiClient } from '../../base/api/client.ts';
import { errorCode, errorStatus } from '../../base/api/errors.ts';
import { failureClass } from '../../base/api/write-failure.ts';
import { apiErrorMessage } from '../../base/locale/api-errors.ts';
import { m } from '../../base/locale/i18n.ts';
import { handFocusOn } from '../../base/ui/hand-focus-on.ts';
import { usable } from './original.ts';
import { refreshMedia } from './refresh-media.ts';
import { saveFromMedia } from './save-from-media.ts';

interface DownloadButtonProps {
  readonly workspaceId: string;
  readonly asset: Pick<MediaGetResponse, 'id' | 'original'>;
  readonly label?: string | undefined;
  readonly variant?: 'outline' | 'link';
  readonly className?: string;
}

function say(outcome: 'slow' | 'failed'): void {
  if (outcome === 'slow') toast(m.media_download_slow());
  else toast(m.media_download_failed(), 'destructive');
}

async function linkTo(client: Client, workspaceId: string, mediaId: string): Promise<string> {
  return (await mediaDownload({ client, path: { workspaceId, mediaId } })).data.url;
}

export function DownloadButton(props: DownloadButtonProps) {
  const { workspaceId, asset, label, variant = 'outline', className } = props;
  const client = useApiClient();
  const queryClient = useQueryClient();
  const refresh = () => refreshMedia(queryClient, workspaceId);
  const download = useMutation({
    mutationFn: () => linkTo(client, workspaceId, asset.id),
    onSuccess: (url) => {
      if (asset.original === 'damaged') refresh();
      return saveFromMedia(url, say);
    },
    onError: (error) => {
      if (errorStatus(error) === 401) return;
      toast(apiErrorMessage(errorCode(error)), 'destructive');
      if (failureClass(error) === 'changed') refresh();
    },
  });
  if (!usable(asset.original)) return null;
  return (
    <Button
      ref={handFocusOn}
      type="button"
      size="sm"
      variant={variant}
      aria-label={label}
      aria-disabled={download.isPending}
      className={cn('aria-disabled:opacity-50', className)}
      onClick={() => {
        if (!download.isPending) download.mutate();
      }}
    >
      {m.media_download()}
    </Button>
  );
}

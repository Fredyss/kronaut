import { type Client, type MediaGetResponse, mediaDownload } from '@kronaut/sdk';
import { Button, toast } from '@kronaut/ui';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useApiClient } from '../../base/api/client.ts';
import { errorCode, errorStatus } from '../../base/api/errors.ts';
import { failureClass } from '../../base/api/write-failure.ts';
import { apiErrorMessage } from '../../base/locale/api-errors.ts';
import { m } from '../../base/locale/i18n.ts';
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
  const download = useMutation({
    mutationFn: () => linkTo(client, workspaceId, asset.id),
    onSuccess: (url) => saveFromMedia(url, say),
    onError: (error) => {
      if (errorStatus(error) === 401) return;
      toast(apiErrorMessage(errorCode(error)), 'destructive');
      if (failureClass(error) !== 'changed') return;
      void queryClient.invalidateQueries({ queryKey: ['media', workspaceId] });
    },
  });
  if (asset.original !== 'stored') return null;
  return (
    <Button
      type="button"
      size="sm"
      variant={variant}
      aria-label={label}
      className={className}
      disabled={download.isPending}
      onClick={() => download.mutate()}
    >
      {m.media_download()}
    </Button>
  );
}

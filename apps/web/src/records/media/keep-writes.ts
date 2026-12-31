import { mediaKeep, mediaUnkeep } from '@kronaut/sdk';
import { toast } from '@kronaut/ui';
import { useQueryClient } from '@tanstack/react-query';
import { useKeyedWrite } from '../../base/api/keyed-write.ts';
import { m } from '../../base/locale/i18n.ts';
import { mediaRecords } from './refresh-media.ts';

export function useKeep(workspaceId: string) {
  const queryClient = useQueryClient();
  const request = (operation: 'keep' | 'unkeep') => (mediaId: string) => ({
    operation,
    path: { workspaceId, mediaId },
  });
  // A first read that began before the change goes on through a refresh and would bring the old state.
  const stopReads = () => queryClient.cancelQueries({ queryKey: ['media', workspaceId] });
  const effects = {
    refresh: () => mediaRecords(workspaceId),
    report: 'toast',
    says: { codes: { media_cleared: () => m.video_cleared() } },
  } as const;
  const keep = useKeyedWrite(
    {
      kind: 'replace',
      request: request('keep'),
      route: (client, keyed) => mediaKeep({ client, ...keyed }),
    },
    { ...effects, done: stopReads },
  );
  const unkeep = useKeyedWrite(
    {
      kind: 'replace',
      request: request('unkeep'),
      route: (client, keyed) => mediaUnkeep({ client, ...keyed }),
    },
    {
      ...effects,
      done: () => {
        toast(m.video_unkept());
        return stopReads();
      },
    },
  );
  return { keep, unkeep };
}

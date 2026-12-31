import {
  type Client,
  type MediaClearingGetResponse,
  mediaClearingConfirm,
  mediaClearingGet,
  mediaClearingUpdate,
} from '@kronaut/sdk';
import { toast } from '@kronaut/ui';
import { queryOptions, useQueryClient } from '@tanstack/react-query';
import { useKeyedWrite } from '../../base/api/keyed-write.ts';
import { m as workspaceText } from '../../i18n/workspace.ts';
import { mediaRecords } from '../../records/media/refresh-media.ts';

export type Clearing = MediaClearingGetResponse;
export type Amount = Clearing['stored'];

export const DAYS_MAX = 365;
export const DAYS_FILLED_IN = '30';

// Under the media, so whatever refreshes them after an upload, a delete or "Keep" refreshes these numbers too.
function clearingKey(workspaceId: string) {
  return ['media', workspaceId, 'clearing'] as const;
}

export function clearingQuery(client: Client, workspaceId: string) {
  return queryOptions({
    queryKey: clearingKey(workspaceId),
    queryFn: async () => (await mediaClearingGet({ client, path: { workspaceId } })).data,
  });
}

export function daysOf(typed: string): number | null {
  const days = /^\d{1,3}$/.test(typed.trim()) ? Number(typed) : 0;
  return days >= 1 && days <= DAYS_MAX ? days : null;
}

function useShowAnswer(workspaceId: string) {
  const queryClient = useQueryClient();
  return (answer: Clearing) => queryClient.setQueryData(clearingKey(workspaceId), answer);
}

export function useChangeDays(workspaceId: string) {
  const show = useShowAnswer(workspaceId);
  return useKeyedWrite(
    {
      kind: 'replace',
      request: (clearAfterDays: number | null) => ({
        path: { workspaceId },
        body: { clearAfterDays },
      }),
      route: (client, keyed) => mediaClearingUpdate({ client, ...keyed }),
    },
    {
      refresh: () => mediaRecords(workspaceId),
      done: (answer) => {
        const { clearAfterDays } = answer;
        show(answer);
        toast(
          clearAfterDays === null
            ? workspaceText.storage_off_done()
            : workspaceText.storage_on_done({ count: clearAfterDays }),
        );
      },
      report: 'inline',
    },
  );
}

export function useConfirmClearing(workspaceId: string, onDone: () => void) {
  const show = useShowAnswer(workspaceId);
  return useKeyedWrite(
    {
      kind: 'replace',
      request: () => ({ operation: 'confirm', path: { workspaceId } }),
      route: (client, keyed) => mediaClearingConfirm({ client, ...keyed }),
    },
    {
      refresh: () => mediaRecords(workspaceId),
      done: (answer) => {
        show(answer);
        toast(workspaceText.storage_restored_done());
        onDone();
      },
      report: 'inline',
    },
  );
}

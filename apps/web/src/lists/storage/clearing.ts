import {
  type Client,
  type MediaClearingGetResponse,
  type MediaClearingUpdateResponse,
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

// The answer has no numbers and no date. The old date is wrong by now, so none shows until both are read again.
function useShowAnswer(workspaceId: string) {
  const queryClient = useQueryClient();
  return (answer: MediaClearingUpdateResponse) =>
    queryClient.setQueryData<Clearing>(
      clearingKey(workspaceId),
      (old) => old && { ...old, ...answer, nextClearsOn: null },
    );
}

function changedText(answer: MediaClearingUpdateResponse): string {
  const { clearAfterDays, needsConfirmation, publishingPaused } = answer;
  if (clearAfterDays === null) return workspaceText.storage_off_done();
  if (needsConfirmation) return workspaceText.storage_days_saved();
  if (publishingPaused) return workspaceText.storage_saved_paused();
  return workspaceText.storage_on_done({ count: clearAfterDays });
}

export function useChangeDays(workspaceId: string) {
  const show = useShowAnswer(workspaceId);
  return useKeyedWrite(
    {
      kind: 'replace',
      failsOffline: true,
      request: (clearAfterDays: number | null) => ({
        path: { workspaceId },
        body: { clearAfterDays },
      }),
      route: (client, keyed) => mediaClearingUpdate({ client, ...keyed }),
    },
    {
      refresh: () => mediaRecords(workspaceId),
      done: (answer) => {
        show(answer);
        toast(changedText(answer));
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
      failsOffline: true,
      request: () => ({ operation: 'confirm', path: { workspaceId } }),
      route: (client, keyed) => mediaClearingConfirm({ client, ...keyed }),
    },
    {
      refresh: () => mediaRecords(workspaceId),
      done: (answer) => {
        show(answer);
        toast(
          answer.publishingPaused
            ? workspaceText.storage_saved_paused()
            : workspaceText.storage_restored_done(),
        );
        onDone();
      },
      report: 'inline',
    },
  );
}

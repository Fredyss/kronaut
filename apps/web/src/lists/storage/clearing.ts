import {
  type Client,
  type MediaClearingGetResponse,
  type MediaClearingUpdateData,
  type MediaClearingUpdateResponse,
  mediaClearingConfirm,
  mediaClearingGet,
  mediaClearingUpdate,
} from '@kronaut/sdk';
import { toast } from '@kronaut/ui';
import { queryOptions, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { errorCode } from '../../base/api/errors.ts';
import { useKeyedWrite } from '../../base/api/keyed-write.ts';
import { stepOf } from '../../base/api/write-failure.ts';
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

function goesOnText({ clearAfterDays, publishingPaused }: MediaClearingUpdateResponse): string {
  if (clearAfterDays === null) return workspaceText.storage_off_done();
  if (publishingPaused) return workspaceText.storage_saved_paused();
  return workspaceText.storage_restored_done();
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
      kind: 'set',
      failsOffline: true,
      request: (body: MediaClearingUpdateData['body']) => ({ path: { workspaceId }, body }),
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

const SAYS = { codes: { version_conflict: workspaceText.storage_changed } };

// The change of the days, from the ones that the page shows. When they are different by now, nobody has seen what the
// change would do: the server refuses it, and a password isn't asked for it any longer. Turning off is always right.
export function useDaysChange(workspaceId: string, shown: number | null) {
  const change = useChangeDays(workspaceId);
  const [overtaken, setOvertaken] = useState<'same' | 'other' | null>(null);
  const { problem, asksPassword } = stepOf(change.error, SAYS);
  if (asksPassword && overtaken === null && change.variables?.expectedDays !== shown) {
    setOvertaken(change.variables?.clearAfterDays === shown ? 'same' : 'other');
  }
  const send = (body: MediaClearingUpdateData['body']) => {
    setOvertaken(null);
    change.mutate(body);
  };
  return {
    pending: change.isPending,
    failed: change.isError,
    problem: overtaken === 'other' ? workspaceText.storage_changed() : problem,
    asksPassword: asksPassword && overtaken === null,
    refused: overtaken === 'other' || errorCode(change.error) === 'version_conflict',
    save: (days: number) => send({ clearAfterDays: days, expectedDays: shown }),
    turnOff: () => send({ clearAfterDays: null }),
    retry: change.retry,
    reset() {
      setOvertaken(null);
      change.reset();
    },
  };
}

export function useConfirmClearing(workspaceId: string) {
  const show = useShowAnswer(workspaceId);
  return useKeyedWrite(
    {
      kind: 'set',
      failsOffline: true,
      request: () => ({ operation: 'confirm', path: { workspaceId } }),
      route: (client, keyed) => mediaClearingConfirm({ client, ...keyed }),
    },
    {
      refresh: () => mediaRecords(workspaceId),
      done: (answer) => {
        show(answer);
        toast(goesOnText(answer));
      },
      report: 'inline',
    },
  );
}

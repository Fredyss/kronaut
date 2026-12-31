import {
  channelsSelectionCancel,
  channelsSelectionConfirm,
  channelsSelectionRead,
} from '@kronaut/sdk';
import { Button, Modal, toast } from '@kronaut/ui';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useId, useState } from 'react';
import { useApiClient } from '../../base/api/client.ts';
import { detailCodes, errorCode, errorStatus } from '../../base/api/errors.ts';
import { useWriteKey } from '../../base/api/write-key.ts';
import { apiErrorMessage } from '../../base/locale/api-errors.ts';
import { m } from '../../base/locale/i18n.ts';
import { m as channelsText } from '../../i18n/channels.ts';
import { channelsKey } from './queries.ts';

const MAX_PICK = 100;

export interface PickChannelsProps {
  readonly workspaceId: string;
  readonly selectionId: string;
  onClose(): void;
}

function pickProblem(error: unknown): string {
  if (errorStatus(error) === 404) return channelsText.channels_pick_expired();
  if (detailCodes(error).includes('too_many_accounts')) {
    return channelsText.channels_error_too_many_accounts({ max: MAX_PICK });
  }
  return apiErrorMessage(errorCode(error));
}

export function usePickWrites({ workspaceId, selectionId, onClose }: PickChannelsProps) {
  const client = useApiClient();
  const queryClient = useQueryClient();
  const key = useWriteKey('create');
  const cancelKey = useWriteKey('delete');
  const path = { workspaceId, selectionId };
  const confirm = useMutation({
    mutationFn: async (accounts: readonly string[]) => {
      const body = { accounts: [...accounts].sort() };
      return (
        await key.send({ path, body }, (keyed) => channelsSelectionConfirm({ client, ...keyed }))
      ).data;
    },
    onSuccess: ({ connected }) => {
      key.done();
      toast(channelsText.channels_pick_connected({ count: connected.length }));
      onClose();
    },
    onError: (error) => key.failed(error),
    onSettled: () => queryClient.invalidateQueries({ queryKey: channelsKey(workspaceId) }),
  });
  const cancel = useMutation({
    mutationFn: async () => {
      await cancelKey.send({ path }, (keyed) => channelsSelectionCancel({ client, ...keyed }));
    },
    onSuccess: () => cancelKey.done(),
    onError: (error) => cancelKey.failed(error),
    onSettled: onClose,
  });
  return { confirm, cancel };
}

export function PickChannels(props: PickChannelsProps) {
  const { workspaceId, selectionId } = props;
  const client = useApiClient();
  const titleId = useId();
  const bodyId = useId();
  const [chosen, setChosen] = useState<ReadonlySet<string>>(new Set());
  const selection = useQuery({
    queryKey: ['channel-selection', workspaceId, selectionId],
    queryFn: async () =>
      (await channelsSelectionRead({ client, path: { workspaceId, selectionId } })).data,
    retry: false,
    staleTime: Number.POSITIVE_INFINITY,
  });
  const { confirm, cancel } = usePickWrites(props);
  const items = selection.data?.items ?? [];
  const failure = selection.error ?? confirm.error;
  const gone = failure !== null && errorStatus(failure) === 404;
  const toggle = (id: string, on: boolean) => {
    const next = new Set(chosen);
    if (on) next.add(id);
    else next.delete(id);
    setChosen(next);
  };
  const close = () => (gone ? props.onClose() : cancel.mutate());
  return (
    <Modal labelledBy={titleId} describedBy={bodyId} onCancel={close}>
      <div className="flex flex-col gap-4">
        <h2 id={titleId} className="font-medium text-lg">
          {channelsText.channels_pick_title()}
        </h2>
        <p id={bodyId} className="text-muted-foreground text-sm">
          {channelsText.channels_pick_body()}
        </p>
        {gone ? null : (
          <ul className="flex max-h-80 flex-col gap-1 overflow-y-auto">
            {items.map((item) => (
              <li key={item.id}>
                <label className="flex items-center gap-3 rounded-lg p-2 text-sm hover:bg-secondary">
                  <input
                    type="checkbox"
                    checked={chosen.has(item.id)}
                    onChange={(event) => toggle(item.id, event.currentTarget.checked)}
                    className="size-4 shrink-0 accent-primary"
                  />
                  <span className="wrap-break-word flex min-w-0 flex-wrap gap-x-3">
                    <span className="min-w-0 font-medium">{item.displayName}</span>
                    {item.handle === null ? null : (
                      <span className="min-w-0 text-muted-foreground">{item.handle}</span>
                    )}
                  </span>
                </label>
              </li>
            ))}
          </ul>
        )}
        {failure !== null && errorStatus(failure) !== 401 ? (
          <p role="alert" className="text-destructive text-sm">
            {pickProblem(failure)}
          </p>
        ) : null}
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="ghost" disabled={cancel.isPending} onClick={close}>
            {gone ? m.dialog_close() : m.inbox_cancel()}
          </Button>
          {gone ? null : (
            <Button
              type="button"
              disabled={chosen.size === 0 || confirm.isPending}
              onClick={() => confirm.mutate([...chosen])}
            >
              {channelsText.channels_pick_confirm({ count: chosen.size })}
            </Button>
          )}
        </div>
      </div>
    </Modal>
  );
}

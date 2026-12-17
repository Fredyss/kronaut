import { type NotificationsMarkReadData, notificationsMarkRead } from '@kronaut/sdk';
import { toast } from '@kronaut/ui';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useApiClient } from '../../base/api/client.ts';
import { isUnauthenticated } from '../../base/api/errors.ts';
import { useWriteKey } from '../../base/api/write-key.ts';
import { m } from '../../base/locale/i18n.ts';
import { type NotificationList, notificationsKey } from './queries.ts';

export type MarkReadBody = NotificationsMarkReadData['body'];

export function useMarkRead(workspaceId: string) {
  const client = useApiClient();
  const queryClient = useQueryClient();
  const queryKey = notificationsKey(workspaceId);
  const key = useWriteKey('replace');
  return useMutation({
    mutationFn: async (body: MarkReadBody) =>
      (
        await key.send({ path: { workspaceId }, body }, (keyed) =>
          notificationsMarkRead({ client, ...keyed }),
        )
      ).data,
    onSuccess: ({ unread }) => {
      key.done();
      queryClient.setQueryData<NotificationList>(queryKey, (list) =>
        list === undefined ? list : { ...list, unread },
      );
    },
    onError: (error) => {
      key.failed(error);
      if (!isUnauthenticated(error)) toast(m.notifications_mark_failed(), 'destructive');
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey }),
  });
}

import {
  type Client,
  destinationsCancel,
  destinationsMarkPublished,
  destinationsSendAgain,
} from '@kronaut/sdk';
import { toast } from '@kronaut/ui';
import { type QueryClient, useMutation, useQueryClient } from '@tanstack/react-query';
import { useApiClient } from '../../base/api/client.ts';
import { errorCode, errorDetails, isUnauthenticated } from '../../base/api/errors.ts';
import { failureClass } from '../../base/api/write-failure.ts';
import { useWriteKeys, type WriteKey } from '../../base/api/write-key.ts';
import { apiErrorMessage } from '../../base/locale/api-errors.ts';
import { sentIssueMessage } from '../../composer/compose/issues.ts';
import { m as inboxText } from '../../i18n/inbox.ts';
import { type Post, postKey, postsKey } from '../../records/posts/queries.ts';
import { postRefusal } from '../../records/posts/refusal.ts';
import { type NeedsActionItem, needsActionKey } from './queries.ts';

export type ResolveKind = 'mark' | 'send' | 'cancel';

export type Outcome = 'done' | 'duplicate_risk' | 'failed';

export interface ResolveRequest {
  readonly kind: ResolveKind;
  readonly acknowledge: boolean;
}

const ACTIONS: Readonly<Record<NeedsActionItem['state'], readonly ResolveKind[]>> = {
  unconfirmed: ['mark', 'send'],
  awaiting_manual: ['mark', 'cancel'],
  failed: ['send', 'cancel'],
  blocked: ['send', 'cancel'],
};

export function actionsFor(state: NeedsActionItem['state']): readonly ResolveKind[] {
  return ACTIONS[state];
}

const DONE: Readonly<Record<ResolveKind, () => string>> = {
  mark: () => inboxText.inbox_marked(),
  send: () => inboxText.inbox_sent_again(),
  cancel: () => inboxText.inbox_canceled(),
};

interface Body {
  readonly expectedVersion: number;
  readonly mode?: 'asap';
  readonly acknowledgeDuplicate?: boolean;
}

interface Call {
  readonly client: Client;
  readonly workspaceId: string;
  readonly item: NeedsActionItem;
  readonly kind: ResolveKind;
  readonly body: Body;
}

function bodyOf(item: NeedsActionItem, request: ResolveRequest): Body {
  const expectedVersion = item.version;
  if (request.kind !== 'send') return { expectedVersion };
  return request.acknowledge
    ? { expectedVersion, mode: 'asap', acknowledgeDuplicate: true }
    : { expectedVersion, mode: 'asap' };
}

async function call({ client, workspaceId, item, kind, body }: Call, key: WriteKey): Promise<Post> {
  const path = { workspaceId, postId: item.postId, destinationId: item.destinationId };
  if (kind === 'mark') {
    return (
      await key.send({ path, body }, (keyed) => destinationsMarkPublished({ client, ...keyed }))
    ).data;
  }
  if (kind === 'cancel') {
    return (await key.send({ path, body }, (keyed) => destinationsCancel({ client, ...keyed })))
      .data;
  }
  const sent = { ...body, mode: 'asap' as const };
  return (
    await key.send({ path, body: sent }, (keyed) => destinationsSendAgain({ client, ...keyed }))
  ).data;
}

const LATER_PART = /(?:^|\.)items\.[1-9]/;

function failureMessage(error: unknown): string {
  const detail = errorDetails(error)[0];
  if (detail === undefined) return apiErrorMessage(errorCode(error));
  return sentIssueMessage(detail.code, LATER_PART.test(detail.path));
}

function refresh(queryClient: QueryClient, workspaceId: string): Promise<void> {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: needsActionKey(workspaceId) }),
    queryClient.invalidateQueries({ queryKey: postsKey(workspaceId) }),
  ]).then(() => undefined);
}

function failed(error: unknown): Outcome {
  if (postRefusal(error) === 'duplicate_risk') return 'duplicate_risk';
  const kind = failureClass(error);
  if (kind === 'changed' || kind === 'refresh-and-retry') {
    toast(inboxText.inbox_changed());
  } else if (!isUnauthenticated(error)) {
    toast(failureMessage(error), 'destructive');
  }
  return 'failed';
}

export function useResolve(workspaceId: string, item: NeedsActionItem) {
  const client = useApiClient();
  const queryClient = useQueryClient();
  const keyFor = useWriteKeys('create');
  const mutation = useMutation({
    mutationFn: (request: ResolveRequest) => {
      const body = bodyOf(item, request);
      return call({ client, workspaceId, item, kind: request.kind, body }, keyFor(request.kind));
    },
    onSuccess: async (post, request) => {
      keyFor(request.kind).done();
      queryClient.setQueryData(postKey(workspaceId, post.id), post);
      toast(DONE[request.kind]());
      await refresh(queryClient, workspaceId);
    },
    onError: (error, request) => keyFor(request.kind).failed(error),
  });
  const run = async (request: ResolveRequest): Promise<Outcome> => {
    try {
      await mutation.mutateAsync(request);
      return 'done';
    } catch (error) {
      void refresh(queryClient, workspaceId);
      return failed(error);
    }
  };
  return { run, pending: mutation.isPending };
}

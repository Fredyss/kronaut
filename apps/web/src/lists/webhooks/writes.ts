import {
  webhooksChangeUrl,
  webhooksConfirm,
  webhooksCreate,
  webhooksDelete,
  webhooksRotateSecret,
  webhooksTest,
  webhooksUpdate,
} from '@kronaut/sdk';
import { toast } from '@kronaut/ui';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useApiClient } from '../../base/api/client.ts';
import { detailCodes, errorCode, errorStatus } from '../../base/api/errors.ts';
import { useKeyedWrite } from '../../base/api/keyed-write.ts';
import { useWriteKey } from '../../base/api/write-key.ts';
import { apiErrorMessage } from '../../base/locale/api-errors.ts';
import { m as integrationsText } from '../../i18n/integrations.ts';
import { restorePauseKey } from '../../records/restore-pause/queries.ts';
import { TEST_SAYS } from './errors.ts';
import { type Endpoint, type WebhookEvent, webhooksKey } from './queries.ts';

interface EndpointDraft {
  readonly url: string;
  readonly events: readonly WebhookEvent[];
}

export interface Revealed {
  readonly secret: string;
  readonly previousUntil: string | null;
  readonly eventsSaved?: boolean;
}

// The server stores an address the way URL writes it, so `https://a.test` and `https://A.test/` are the same one.
export function movesTo(typed: string, endpoint: Pick<Endpoint, 'url'>): boolean {
  const address = typed.trim();
  return (URL.parse(address)?.href ?? address) !== endpoint.url;
}

function reportFailure(error: unknown): void {
  if (errorStatus(error) !== 401) toast(apiErrorMessage(errorCode(error)), 'destructive');
}

function useInvalidate(workspaceId: string) {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: webhooksKey(workspaceId) });
}

export function useSaveEndpoint(
  workspaceId: string,
  endpoint: Pick<Endpoint, 'id' | 'url'> | null,
  onSaved: (revealed: Revealed | null) => void,
) {
  const client = useApiClient();
  const settled = useInvalidate(workspaceId);
  const key = useWriteKey('replace');
  return useMutation({
    mutationFn: async (draft: EndpointDraft): Promise<Revealed | null> => {
      const url = draft.url.trim();
      const events = [...draft.events];
      if (endpoint === null) {
        const body = { url, events };
        const created = (await webhooksCreate({ client, path: { workspaceId }, body })).data;
        return { secret: created.secret, previousUntil: null };
      }
      const path = { workspaceId, webhookId: endpoint.id };
      const saveEvents = () =>
        key.send({ path, body: { events } }, (keyed) => webhooksUpdate({ client, ...keyed }));
      if (!movesTo(url, endpoint)) {
        await saveEvents();
        return null;
      }
      // An earlier try can have moved the endpoint without its answer arriving; the events are still to be saved.
      const alreadyMoved = async (error: unknown): Promise<never> => {
        if (detailCodes(error).includes('url_unchanged')) await saveEvents();
        throw error;
      };
      const change = webhooksChangeUrl({ client, path, body: { url } });
      const changed = (await change.catch(alreadyMoved)).data;
      // The new secret shows only once, so it is shown even when saving the events fails after it.
      const eventsSaved = await saveEvents().then(
        () => true,
        (error: unknown) => {
          reportFailure(error);
          return false;
        },
      );
      return { secret: changed.secret, previousUntil: null, eventsSaved };
    },
    onSuccess: (revealed) => {
      key.done();
      if (revealed?.eventsSaved !== false) toast(integrationsText.integrations_webhooks_saved());
      onSaved(revealed);
    },
    onError: (error) => key.failed(error),
    onSettled: settled,
  });
}

interface EndpointCallbacks {
  onDeleted(): void;
  onRevealed(revealed: Revealed): void;
}

export function useEndpointWrites(
  workspaceId: string,
  webhookId: string,
  { onDeleted, onRevealed }: EndpointCallbacks,
) {
  const client = useApiClient();
  const settled = useInvalidate(workspaceId);
  const path = { workspaceId, webhookId };
  const refresh = () => [webhooksKey(workspaceId), restorePauseKey(workspaceId)];
  const toggle = useKeyedWrite(
    {
      kind: 'replace',
      request: (enabled: boolean) => ({ path, body: { enabled } }),
      route: (client, keyed) => webhooksUpdate({ client, ...keyed }),
    },
    {
      refresh,
      done: (_result, enabled) =>
        toast(
          enabled
            ? integrationsText.integrations_webhooks_turned_on()
            : integrationsText.integrations_webhooks_turned_off(),
        ),
      report: 'toast',
    },
  );
  const test = useKeyedWrite(
    {
      kind: 'repeatable-create',
      request: () => ({ path }),
      route: (client, keyed) => webhooksTest({ client, ...keyed }),
    },
    {
      refresh,
      done: () => toast(integrationsText.integrations_webhooks_test_sent()),
      report: 'toast',
      says: TEST_SAYS,
    },
  );
  const rotate = useMutation({
    mutationFn: async () => (await webhooksRotateSecret({ client, path })).data,
    onSuccess: (rotated) =>
      onRevealed({ secret: rotated.secret, previousUntil: rotated.previousSecretExpiresAt }),
    onError: reportFailure,
    onSettled: settled,
  });
  const remove = useKeyedWrite(
    {
      kind: 'delete',
      request: () => ({ path }),
      route: (client, keyed) => webhooksDelete({ client, ...keyed }),
    },
    {
      refresh,
      done: () => {
        toast(integrationsText.integrations_webhooks_deleted());
        onDeleted();
      },
      report: 'toast',
    },
  );
  return { toggle, test, rotate, remove };
}

export function useConfirmEndpoint(workspaceId: string, webhookId: string) {
  return useKeyedWrite(
    {
      kind: 'replace',
      request: () => ({ path: { workspaceId, webhookId } }),
      route: (client, keyed) => webhooksConfirm({ client, ...keyed }),
    },
    {
      refresh: () => [webhooksKey(workspaceId), restorePauseKey(workspaceId)],
      done: () => toast(integrationsText.integrations_webhooks_confirmed()),
      report: 'inline',
    },
  );
}

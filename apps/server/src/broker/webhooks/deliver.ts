import type { HttpClient } from '@kronaut/egress';
import { sql } from 'kysely';
import type { Logger } from 'pino';
import type { Temporal } from 'temporal-polyfill';
import type { BrokerAnswer, BrokerInput } from '../../base/broker/actions.ts';
import { openWebhookSecrets } from '../../infrastructure/credentials/webhook-secret.ts';
import { postWebhook } from './egress.ts';
import type { WebhookDeps } from './save.ts';
import { webhookHeaders } from './sign.ts';

export interface SendDeps extends WebhookDeps {
  readonly http: HttpClient;
  readonly logger: Logger;
  readonly now: () => Temporal.Instant;
}

type Delivery = NonNullable<Awaited<ReturnType<typeof claimed>>>;

// Only the attempt the app holds right now is sent, so a call that comes late sends nothing.
function claimed({ db }: SendDeps, input: BrokerInput<'webhook.deliver'>) {
  return db.withTenant(input.workspaceId, { kind: 'system' }, (trx) =>
    trx
      .selectFrom('webhook_deliveries as d')
      .innerJoin('webhook_endpoints as e', (join) =>
        join.onRef('e.workspace_id', '=', 'd.workspace_id').onRef('e.id', '=', 'd.endpoint_id'),
      )
      .innerJoin('webhook_events as v', (join) =>
        join.onRef('v.workspace_id', '=', 'd.workspace_id').onRef('v.id', '=', 'd.event_id'),
      )
      .select(['d.endpoint_id', 'd.event_id', 'e.url', 'e.kek_version'])
      .select(['e.secret_ciphertext', 'e.secret_nonce', 'e.secret_wrapped_dek'])
      .select([
        'e.previous_secret_ciphertext',
        'e.previous_secret_nonce',
        'e.previous_secret_wrapped_dek',
      ])
      .select([
        sql<boolean>`coalesce(e.previous_secret_expires_at > now(), false)`.as('with_previous'),
        sql<string>`v.payload::text`.as('body'),
      ])
      .where('d.workspace_id', '=', input.workspaceId)
      .where('d.id', '=', input.deliveryId)
      .where('d.state', '=', 'delivering')
      .where('d.attempt_count', '=', input.attempt)
      .where(sql<boolean>`d.next_attempt_at > now()`)
      .where('e.enabled', '=', true)
      .where('e.paused_at', 'is', null)
      .executeTakeFirst(),
  );
}

async function readClaimed(deps: SendDeps, input: BrokerInput<'webhook.deliver'>) {
  try {
    return await claimed(deps, input);
  } catch (error) {
    deps.logger.error(
      { deliveryId: input.deliveryId, errName: error instanceof Error ? error.name : 'unknown' },
      'a webhook delivery could not be read',
    );
    return null;
  }
}

function signed(deps: SendDeps, workspaceId: string, row: Delivery): Record<string, string> | null {
  try {
    const aad = { endpointId: row.endpoint_id, workspaceId };
    const secrets = openWebhookSecrets(deps.keyring, aad, row, row.with_previous);
    const timestamp = Math.floor(deps.now().epochMilliseconds / 1000);
    return webhookHeaders(secrets, { id: row.event_id, timestamp, body: row.body });
  } catch (error) {
    deps.logger.error(
      { endpointId: row.endpoint_id, errName: error instanceof Error ? error.name : 'unknown' },
      'a webhook delivery could not be signed',
    );
    return null;
  }
}

export async function deliverWebhook(
  deps: SendDeps,
  input: BrokerInput<'webhook.deliver'>,
  signal: AbortSignal,
): Promise<BrokerAnswer<'webhook.deliver'>> {
  const row = await readClaimed(deps, input);
  if (row === null) return { kind: 'not_sent' };
  if (row === undefined) return { kind: 'stale' };
  const headers = signed(deps, input.workspaceId, row);
  if (headers === null) return { kind: 'failed', status: null, error: 'internal' };
  const request = { url: row.url, headers, body: row.body, signal };
  const outcome = await postWebhook(deps.http, request);
  return outcome.ok
    ? { kind: 'delivered', status: outcome.status }
    : { kind: 'failed', status: outcome.status, error: outcome.error };
}

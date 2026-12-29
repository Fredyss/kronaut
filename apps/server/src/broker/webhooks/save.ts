import { randomUUID } from 'node:crypto';
import type { Keyring } from '@kronaut/credentials';
import type { Database, TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import type { BrokerAnswer, BrokerInput } from '../../base/broker/actions.ts';
import { InvalidRequest } from '../../base/broker/dispatch.ts';
import { endpointUrl, newSigningSecret } from '../../identity/webhooks/endpoints/input.ts';
import {
  PREVIOUS_SECRET_OVERLAP_HOURS,
  WORKSPACE_MAX,
} from '../../identity/webhooks/endpoints/limits.ts';
import {
  openWebhookSecrets,
  sealWebhookSecrets,
} from '../../infrastructure/credentials/webhook-secret.ts';

export interface WebhookDeps {
  readonly db: Database;
  readonly keyring: Keyring;
}

type EndpointInput = BrokerInput<'webhook.rotate'>;
type Asked = Pick<EndpointInput, 'workspaceId' | 'who'>;

function checkedUrl(value: string): string {
  try {
    return endpointUrl(value);
  } catch {
    throw new InvalidRequest('the endpoint URL can never be delivered to');
  }
}

// The URL can carry a token and the secret stays sealed, so events name the endpoint by id only.
async function audit(
  trx: TenantDb,
  { workspaceId, who }: Asked,
  event: { readonly action: string; readonly endpointId: string; readonly args?: object },
): Promise<void> {
  await trx
    .insertInto('audit_events')
    .values({
      workspace_id: workspaceId,
      actor_kind: 'user',
      actor_id: who.userId,
      surface: 'ui',
      action: event.action,
      resource_kind: 'webhook_endpoint',
      resource_id: event.endpointId,
      outcome: 'ok',
      args_summary: JSON.stringify(event.args ?? {}),
      correlation_id: randomUUID(),
      request_id: who.requestId,
    })
    .execute();
}

function inWorkspace<T>(
  { db }: WebhookDeps,
  { workspaceId, who }: Asked,
  run: (trx: TenantDb) => Promise<T>,
): Promise<T> {
  return db.withTenant(workspaceId, { kind: 'user', id: who.userId }, run);
}

function lockEndpoint(trx: TenantDb, { workspaceId, endpointId }: EndpointInput) {
  return trx
    .selectFrom('webhook_endpoints')
    .select(['url', 'secret_ciphertext', 'secret_nonce', 'secret_wrapped_dek', 'kek_version'])
    .select(['previous_secret_ciphertext', 'previous_secret_nonce', 'previous_secret_wrapped_dek'])
    .where('workspace_id', '=', workspaceId)
    .where('id', '=', endpointId)
    .forUpdate()
    .executeTakeFirst();
}

async function hasRoom(trx: TenantDb, workspaceId: string): Promise<boolean> {
  await sql`select pg_advisory_xact_lock(hashtextextended(${`webhook_endpoints:${workspaceId}`}, 0))`.execute(
    trx,
  );
  const { total } = await trx
    .selectFrom('webhook_endpoints')
    .select(sql<number>`count(*)::integer`.as('total'))
    .where('workspace_id', '=', workspaceId)
    .executeTakeFirstOrThrow();
  return total < WORKSPACE_MAX;
}

export async function createEndpoint(
  deps: WebhookDeps,
  input: BrokerInput<'webhook.create'>,
): Promise<BrokerAnswer<'webhook.create'>> {
  const { workspaceId, events, description } = input;
  const url = checkedUrl(input.url);
  return await inWorkspace(deps, input, async (trx) => {
    if (!(await hasRoom(trx, workspaceId))) return { kind: 'full' };
    const endpointId = randomUUID();
    const secret = newSigningSecret();
    await trx
      .insertInto('webhook_endpoints')
      .values({
        workspace_id: workspaceId,
        id: endpointId,
        url,
        events,
        description,
        created_by_user_id: input.who.userId,
        ...sealWebhookSecrets(
          deps.keyring,
          { endpointId, workspaceId },
          { current: secret, previous: null },
        ),
      })
      .execute();
    await audit(trx, input, {
      action: 'webhook_endpoint.created',
      endpointId,
      args: { events },
    });
    return { kind: 'secret', endpointId, secret };
  });
}

// Neither the old secret nor a previous one may sign for the new address, so there is no overlap.
export async function changeUrl(
  deps: WebhookDeps,
  input: BrokerInput<'webhook.change_url'>,
): Promise<BrokerAnswer<'webhook.change_url'>> {
  const { workspaceId, endpointId } = input;
  const url = checkedUrl(input.url);
  return await inWorkspace(deps, input, async (trx) => {
    const row = await lockEndpoint(trx, input);
    if (row === undefined) return { kind: 'not_found' };
    if (row.url === url) return { kind: 'unchanged' };
    const secret = newSigningSecret();
    await trx
      .updateTable('webhook_endpoints')
      .set({
        url,
        ...sealWebhookSecrets(
          deps.keyring,
          { endpointId, workspaceId },
          { current: secret, previous: null },
        ),
        previous_secret_expires_at: null,
        consecutive_failures: 0,
        failing_since: null,
      })
      .where('workspace_id', '=', workspaceId)
      .where('id', '=', endpointId)
      .execute();
    await audit(trx, input, { action: 'webhook_endpoint.url_changed', endpointId });
    return { kind: 'secret', endpointId, secret };
  });
}

// The old secret is opened and sealed again beside the new one, so both sit under the current KEK.
export async function rotateSecret(
  deps: WebhookDeps,
  input: EndpointInput,
): Promise<BrokerAnswer<'webhook.rotate'>> {
  const { workspaceId, endpointId } = input;
  const aad = { endpointId, workspaceId };
  return await inWorkspace(deps, input, async (trx) => {
    const row = await lockEndpoint(trx, input);
    if (row === undefined) return { kind: 'not_found' };
    const old = openWebhookSecrets(deps.keyring, aad, row, false);
    const secret = newSigningSecret();
    await trx
      .updateTable('webhook_endpoints')
      .set({
        ...sealWebhookSecrets(deps.keyring, aad, { current: secret, previous: old.current }),
        previous_secret_expires_at: sql<Date>`now() + make_interval(hours => ${PREVIOUS_SECRET_OVERLAP_HOURS})`,
      })
      .where('workspace_id', '=', workspaceId)
      .where('id', '=', endpointId)
      .execute();
    await audit(trx, input, { action: 'webhook_endpoint.secret_rotated', endpointId });
    return { kind: 'secret', endpointId, secret };
  });
}

export async function removeEndpoint(
  deps: WebhookDeps,
  input: EndpointInput,
): Promise<BrokerAnswer<'webhook.remove'>> {
  const { workspaceId, endpointId } = input;
  return await inWorkspace(deps, input, async (trx) => {
    const { numDeletedRows } = await trx
      .deleteFrom('webhook_endpoints')
      .where('workspace_id', '=', workspaceId)
      .where('id', '=', endpointId)
      .executeTakeFirstOrThrow();
    if (numDeletedRows === 0n) return { kind: 'not_found' };
    await audit(trx, input, { action: 'webhook_endpoint.deleted', endpointId });
    return { kind: 'removed' };
  });
}

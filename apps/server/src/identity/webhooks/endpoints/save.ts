import { randomUUID } from 'node:crypto';
import type { WebhookEventType } from '@kronaut/contract';
import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import { askForPerson } from '../../../base/broker/ask.ts';
import type { BrokerClient } from '../../../base/broker/client.ts';
import { HttpError } from '../../../base/http/errors.ts';
import type { RequestContext } from '../../../base/http/request.ts';
import { WORKSPACE_MAX } from './limits.ts';
import {
  type EndpointRef,
  type EndpointRow,
  endpointById,
  endWaitingDeliveries,
  lockEndpoint,
} from './store.ts';

type Ctx = Pick<RequestContext, 'tenant' | 'requestId'>;

export interface EndpointActor {
  readonly ctx: Ctx;
  readonly broker: BrokerClient;
  readonly workspaceId: string;
  readonly userId: string;
}

export interface NewEndpoint {
  readonly url: string;
  readonly events: readonly WebhookEventType[];
  readonly description: string | null;
}

export interface EndpointPatch {
  readonly url?: string | undefined;
  readonly events?: readonly WebhookEventType[] | undefined;
  readonly description?: string | null | undefined;
  readonly enabled?: boolean | undefined;
}

export interface WithSecret {
  readonly row: EndpointRow;
  readonly secret: string;
}

interface EndpointAudit {
  readonly action: string;
  readonly endpointId: string;
  readonly args?: Readonly<Record<string, unknown>>;
}

// The URL can carry a token and the secret never leaves the vault, so events name the endpoint by id only.
export async function auditEndpoint(
  trx: TenantDb,
  actor: EndpointActor,
  { action, endpointId, args }: EndpointAudit,
): Promise<void> {
  await trx
    .insertInto('audit_events')
    .values({
      workspace_id: actor.workspaceId,
      actor_kind: 'user',
      actor_id: actor.userId,
      surface: 'ui',
      action,
      resource_kind: 'webhook_endpoint',
      resource_id: endpointId,
      outcome: 'ok',
      args_summary: JSON.stringify(args ?? {}),
      correlation_id: randomUUID(),
      request_id: actor.ctx.requestId,
    })
    .execute();
}

const NOT_FOUND = () => new HttpError('not_found', 'Not found.');

function refused(code: string, message: string): HttpError {
  return new HttpError('unprocessable', message, { details: [{ path: 'body.url', code }] });
}

function needsNewSecret(): HttpError {
  return refused(
    'url_needs_change_url',
    'A new address needs a new signing secret: use the change-url route.',
  );
}

function whoOf({ ctx, userId }: EndpointActor) {
  return { userId, requestId: ctx.requestId };
}

// Reads the rights once more, so a secret made while they ended is shown to nobody.
async function revealed(
  actor: EndpointActor,
  answer: { readonly endpointId: string; readonly secret: string },
): Promise<WithSecret> {
  const ref = { workspaceId: actor.workspaceId, endpointId: answer.endpointId };
  return { row: await actor.ctx.tenant((trx) => endpointById(trx, ref)), secret: answer.secret };
}

export async function createEndpoint(
  actor: EndpointActor,
  { url, events, description }: NewEndpoint,
): Promise<WithSecret> {
  const answer = await askForPerson(actor.ctx, actor.broker, 'webhook.create', {
    workspaceId: actor.workspaceId,
    url,
    events: [...events],
    description,
    who: whoOf(actor),
  });
  if (answer.kind === 'secret') return await revealed(actor, answer);
  throw new HttpError('conflict', `A workspace has at most ${WORKSPACE_MAX} webhook endpoints.`, {
    details: [{ path: 'body', code: 'webhook_limit' }],
  });
}

export async function changeEndpointUrl(
  actor: EndpointActor,
  ref: EndpointRef,
  url: string,
): Promise<WithSecret> {
  const input = { ...ref, url, who: whoOf(actor) };
  const answer = await askForPerson(actor.ctx, actor.broker, 'webhook.change_url', input);
  if (answer.kind === 'secret') return await revealed(actor, answer);
  if (answer.kind === 'not_found') throw NOT_FOUND();
  throw refused('url_unchanged', 'The endpoint already has this URL.');
}

export async function rotateSecret(actor: EndpointActor, ref: EndpointRef): Promise<WithSecret> {
  const input = { ...ref, who: whoOf(actor) };
  const answer = await askForPerson(actor.ctx, actor.broker, 'webhook.rotate', input);
  if (answer.kind === 'not_found') throw NOT_FOUND();
  return await revealed(actor, answer);
}

export async function deleteEndpoint(actor: EndpointActor, ref: EndpointRef): Promise<void> {
  const input = { ...ref, who: whoOf(actor) };
  const answer = await askForPerson(actor.ctx, actor.broker, 'webhook.remove', input);
  if (answer.kind === 'not_found') throw NOT_FOUND();
}

function enabledChange(row: EndpointRow, enabled: boolean | undefined) {
  if (enabled === undefined || enabled === row.enabled) return {};
  if (!enabled) return { enabled: false, disabled_reason: 'manual' };
  return { enabled: true, disabled_reason: null, consecutive_failures: 0, failing_since: null };
}

export async function updateEndpoint(
  actor: EndpointActor,
  ref: EndpointRef,
  patch: EndpointPatch,
): Promise<EndpointRow> {
  return await actor.ctx.tenant(async (trx) => {
    const row = await lockEndpoint(trx, ref);
    if (patch.url !== undefined && patch.url !== row.url) throw needsNewSecret();
    await trx
      .updateTable('webhook_endpoints')
      .set({
        ...(patch.events === undefined ? {} : { events: [...patch.events] }),
        ...(patch.description === undefined ? {} : { description: patch.description }),
        ...enabledChange(row, patch.enabled),
        updated_at: sql<Date>`now()`,
      })
      .where('workspace_id', '=', ref.workspaceId)
      .where('id', '=', ref.endpointId)
      .execute();
    if (row.enabled && patch.enabled === false) await endWaitingDeliveries(trx, ref);
    const fields = Object.keys(patch).filter(
      (key) => patch[key as keyof EndpointPatch] !== undefined,
    );
    await auditEndpoint(trx, actor, {
      action: 'webhook_endpoint.updated',
      endpointId: ref.endpointId,
      args: { fields, ...(patch.events === undefined ? {} : { events: patch.events }) },
    });
    return await endpointById(trx, ref);
  });
}

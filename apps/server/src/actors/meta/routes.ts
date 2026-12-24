import { defineRoute } from '@kronaut/contract';
import type { Actor, Database } from '@kronaut/db';
import * as z from 'zod';
import { askBroker } from '../../base/broker/ask.ts';
import type { BrokerClient } from '../../base/broker/client.ts';
import { HttpError } from '../../base/http/errors.ts';
import { type BoundRoute, bindRoute } from '../../base/http/request.ts';
import {
  META_DEAUTHORIZE_PATH,
  META_DELETION_PATH,
  takesMetaCallbacks,
} from '../../base/providers/meta-callbacks.ts';
import { enqueueMetaLifecycle } from '../../infrastructure/jobs/jobs.ts';
import { statusLocale, statusText } from './status.ts';
import { type Incoming, insertRequest, type Received, readDeletionRequest } from './store.ts';

const META_BODY_LIMIT = 8 * 1024;
const CONFIRMATION_CODE = /^[A-Z2-7]{20}$/;
const SYSTEM: Actor = { kind: 'system' };
const INVALID = 'The signed request is invalid.';

export interface MetaRouteDeps {
  readonly db: Database;
  readonly broker: BrokerClient;
  readonly subjectKey: Uint8Array;
  readonly publicBaseUrl: string;
}

const ProviderParams = z.object({ provider: z.string() });
const SignedRequestBody = z.object({ signed_request: z.string() });
const CALLBACK = {
  method: 'POST',
  auth: 'public',
  action: null,
  params: ProviderParams,
  body: SignedRequestBody,
  bodyEncoding: 'form',
  tags: ['meta'],
} as const;

const metaDeletionRoute = defineRoute({
  ...CALLBACK,
  id: 'meta.deletion',
  path: META_DELETION_PATH,
  response: z.object({ url: z.string(), confirmation_code: z.string() }),
  summary: 'Meta data deletion callback',
  description:
    'Meta posts a signed request when a person asks to delete their data. Their channels on that network are disconnected and wiped in every workspace; the answer links to a status page. Called by Meta, not by API clients.',
});

const metaDeauthorizeRoute = defineRoute({
  ...CALLBACK,
  id: 'meta.deauthorize',
  path: META_DEAUTHORIZE_PATH,
  response: z.undefined(),
  status: 204,
  summary: 'Meta deauthorize callback',
  description:
    'Meta posts a signed request when a person removes the app. Their channels on that network need reconnecting and their tokens are deleted. Called by Meta, not by API clients.',
});

const metaDeletionStatusRoute = defineRoute({
  id: 'meta.deletion_status',
  method: 'GET',
  path: '/v1/meta/deletion/:code',
  auth: 'public',
  action: null,
  params: z.object({ code: z.string() }),
  response: z.string(),
  responseEncoding: 'text',
  summary: 'Status of a Meta data deletion request',
  description: 'Plain text in English, Slovak or Czech, chosen from Accept-Language.',
  tags: ['meta'],
});

export const META_BODY_LIMITS: Readonly<Record<string, number>> = {
  [metaDeletionRoute.id]: META_BODY_LIMIT,
  [metaDeauthorizeRoute.id]: META_BODY_LIMIT,
};

async function receive(deps: MetaRouteDeps, incoming: Incoming): Promise<Received> {
  const { provider, signedRequest } = incoming;
  if (!takesMetaCallbacks(provider)) throw new HttpError('not_found', 'Not found.');
  const verified = await askBroker(deps.broker, 'meta.verify', { provider, signedRequest });
  if (verified.kind === 'invalid') throw new HttpError('invalid_request', INVALID);
  const userId = verified.subjectId;
  return await deps.db.withActor(SYSTEM, async (trx) => {
    const stored = await insertRequest(trx, { ...incoming, userId, subjectKey: deps.subjectKey });
    if (stored.completed_at === null) await enqueueMetaLifecycle(trx, stored.id);
    return stored;
  });
}

async function deletionStatus(deps: MetaRouteDeps, code: string) {
  if (!CONFIRMATION_CODE.test(code)) return null;
  const row = await deps.db.withActor(SYSTEM, (trx) => readDeletionRequest(trx, code));
  return row === undefined ? null : { completedAt: row.completed_at, matched: row.matched };
}

export function metaRoutes(deps: MetaRouteDeps): BoundRoute[] {
  return [
    bindRoute(metaDeletionRoute, async ({ params, body }) => {
      const incoming = { provider: params.provider, signedRequest: body.signed_request };
      const row = await receive(deps, { ...incoming, kind: 'deletion' });
      const code = row.confirmation_code ?? '';
      const url = new URL(`/v1/meta/deletion/${code}`, deps.publicBaseUrl).toString();
      return { body: { url, confirmation_code: code } };
    }),
    bindRoute(metaDeauthorizeRoute, async ({ params, body }) => {
      const incoming = { provider: params.provider, signedRequest: body.signed_request };
      await receive(deps, { ...incoming, kind: 'deauthorize' });
      return { body: undefined };
    }),
    bindRoute(metaDeletionStatusRoute, async ({ params }, ctx) => {
      const status = await deletionStatus(deps, params.code);
      return { body: statusText(statusLocale(ctx.acceptLanguage), status) };
    }),
  ];
}

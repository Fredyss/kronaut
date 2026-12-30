import { defineRoute } from '@kronaut/contract';
import type { Jwk, ProviderApp } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import * as z from 'zod';
import { HttpError } from '../../base/http/errors.ts';
import { bindRoute } from '../../base/http/request.ts';
import { type ChannelRouteDeps, oauthEntry, PROVIDER_ID, SYSTEM } from './deps.ts';
import { selectAppId } from './workspace-apps/store.ts';

const DOCUMENT_CACHE = 'public, max-age=300';

const publicDocumentRoute = defineRoute({
  id: 'oauth.public_document',
  method: 'GET',
  path: '/oauth/:provider/:name',
  auth: 'public',
  action: null,
  params: z.object({ provider: z.string(), name: z.string() }),
  response: z.record(z.string(), z.unknown()),
  summary: 'A public document the provider fetches, such as client metadata',
  tags: ['channels'],
});

async function publishedApp(
  trx: TenantDb,
  provider: string,
  publicBaseUrl: string,
): Promise<ProviderApp | null> {
  const id = await selectAppId(trx, provider);
  if (id === null) return null;
  const { client_id: clientId } = await trx
    .selectFrom('provider_apps')
    .select('client_id')
    .where('id', '=', id)
    .executeTakeFirstOrThrow();
  const keys = await trx
    .selectFrom('provider_app_keys')
    .select('public_jwk')
    .where('provider_app_id', '=', id)
    .orderBy(sql<number>`case status when 'active' then 0 when 'next' then 1 else 2 end`)
    .orderBy('created_at')
    .orderBy('id')
    .execute();
  const publishedKeys = keys.map((row) => row.public_jwk as Jwk);
  return { clientId, publicBaseUrl, ...(publishedKeys.length === 0 ? {} : { publishedKeys }) };
}

// Networks fetch these at any time, so they come from public columns alone and need no broker.
export function bindPublicDocument(deps: ChannelRouteDeps) {
  return bindRoute(publicDocumentRoute, async ({ params }) => {
    const notFound = new HttpError('not_found', 'Not found.');
    const entry = PROVIDER_ID.test(params.provider)
      ? oauthEntry(deps.providers, params.provider)
      : undefined;
    if (entry?.runtime.publicDocuments === undefined) throw notFound;
    const app = await deps.db.withActor(SYSTEM, (trx) =>
      publishedApp(trx, params.provider, deps.publicBaseUrl),
    );
    if (app === null) throw notFound;
    const all = entry.runtime.publicDocuments(app);
    const document = Object.hasOwn(all, params.name) ? all[params.name] : undefined;
    if (typeof document !== 'object' || document === null || Array.isArray(document)) {
      throw notFound;
    }
    return {
      body: document as Record<string, unknown>,
      headers: { 'cache-control': DOCUMENT_CACHE },
    };
  });
}

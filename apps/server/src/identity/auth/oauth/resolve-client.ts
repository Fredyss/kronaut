import type { Database } from '@kronaut/db';
import type { HttpClient } from '@kronaut/egress';
import type { Temporal } from 'temporal-polyfill';
import {
  ClientDocumentFailed,
  fetchClientDocument,
  isDocumentClientId,
} from './client-document.ts';
import { findClient, type OAuthClient, putDocumentClient } from './clients.ts';

export type ClientProblem = 'unknown_client' | 'client_document_failed';

export type ResolvedClient =
  | { readonly ok: true; readonly client: OAuthClient }
  | { readonly ok: false; readonly problem: ClientProblem };

export interface ClientSource {
  readonly db: Database;
  readonly http: HttpClient;
}

function fresh(client: OAuthClient, now: Temporal.Instant): boolean {
  return client.refetchAfter !== null && client.refetchAfter.getTime() > now.epochMilliseconds;
}

// A stale or unreadable document is never used from the cache: the person consents to what the client says now.
export async function resolveClient(
  source: ClientSource,
  clientId: string,
  now: Temporal.Instant,
): Promise<ResolvedClient> {
  const known = await findClient(source.db, clientId);
  if (!isDocumentClientId(clientId)) {
    return known === null ? { ok: false, problem: 'unknown_client' } : { ok: true, client: known };
  }
  if (known !== null && fresh(known, now)) return { ok: true, client: known };
  try {
    const document = await fetchClientDocument(source.http, clientId, now);
    const stored = await putDocumentClient(source.db, document);
    return stored === null
      ? { ok: false, problem: 'unknown_client' }
      : { ok: true, client: stored };
  } catch (error) {
    if (error instanceof ClientDocumentFailed) {
      return { ok: false, problem: 'client_document_failed' };
    }
    throw error;
  }
}

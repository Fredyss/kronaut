import { randomBytes } from 'node:crypto';
import type { Database } from '@kronaut/db';
import { sql } from 'kysely';
import { SYSTEM } from './tokens.ts';

const CLIENT_ID_BYTES = 16;

export type Registration = 'metadata_document' | 'dynamic';

export interface OAuthClient {
  readonly id: string;
  readonly clientId: string;
  readonly registration: Registration;
  readonly name: string;
  readonly redirectUris: readonly string[];
  readonly refetchAfter: Date | null;
}

export interface ClientMetadata {
  readonly name: string;
  readonly redirectUris: readonly string[];
}

// Only a metadata document's address proves whose app it is; a registered client picks its own name (ADR-0088).
export function verifiedHost(client: Pick<OAuthClient, 'clientId' | 'registration'>) {
  return client.registration === 'metadata_document' ? new URL(client.clientId).host : null;
}

interface ClientRow {
  id: string;
  client_id: string;
  registration: Registration;
  name: string;
  redirect_uris: string[];
  refetch_after: Date | null;
}

export async function findClient(db: Database, clientId: string): Promise<OAuthClient | null> {
  const result = await db.withActor(SYSTEM, (trx) =>
    sql<ClientRow>`select * from oauth_client_find(${clientId})`.execute(trx),
  );
  const row = result.rows[0];
  if (row === undefined) return null;
  return {
    id: row.id,
    clientId: row.client_id,
    registration: row.registration,
    name: row.name,
    redirectUris: row.redirect_uris,
    refetchAfter: row.refetch_after,
  };
}

export async function registerClient(
  db: Database,
  metadata: ClientMetadata,
): Promise<OAuthClient | null> {
  const clientId = `kc_${randomBytes(CLIENT_ID_BYTES).toString('hex')}`;
  const uris = [...metadata.redirectUris];
  const result = await db.withActor(SYSTEM, (trx) =>
    sql<{ id: string | null }>`
      select oauth_client_register(${clientId}, ${metadata.name}, ${uris}::text[]) as id
    `.execute(trx),
  );
  const id = result.rows[0]?.id ?? null;
  if (id === null) return null;
  return {
    id,
    clientId,
    registration: 'dynamic',
    name: metadata.name,
    redirectUris: uris,
    refetchAfter: null,
  };
}

export interface FetchedDocument extends ClientMetadata {
  readonly clientId: string;
  readonly refetchAfter: Date;
}

export async function putDocumentClient(
  db: Database,
  document: FetchedDocument,
): Promise<OAuthClient | null> {
  const uris = [...document.redirectUris];
  const result = await db.withActor(SYSTEM, (trx) =>
    sql<{ id: string | null }>`
      select oauth_client_put_document(${document.clientId}, ${document.name}, ${uris}::text[],
                                       ${document.refetchAfter}) as id
    `.execute(trx),
  );
  const id = result.rows[0]?.id ?? null;
  if (id === null) return null;
  return {
    id,
    clientId: document.clientId,
    registration: 'metadata_document',
    name: document.name,
    redirectUris: uris,
    refetchAfter: document.refetchAfter,
  };
}

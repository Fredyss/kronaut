import { toDate } from '@kronaut/core';
import { EgressError, type EgressPolicy, type HttpClient } from '@kronaut/egress';
import type { Temporal } from 'temporal-polyfill';
import * as z from 'zod';
import { OAuthError } from '../../../base/http/oauth-error.ts';
import type { FetchedDocument } from './clients.ts';
import { clientMetadata } from './registration.ts';

export const CLIENT_METADATA_EGRESS: EgressPolicy = {
  allowedHosts: 'any',
  allowedPorts: [443],
  maxResponseBytes: 64 * 1024,
  timeoutMs: 5000,
  maxRedirects: 0,
};

export const DOCUMENT_CACHE_MAX_SECONDS = 86_400;
const URL_MAX = 2048;
const MAX_AGE = /^max-age=(\d{1,10})$/;

const DocumentSchema = z.object({
  client_id: z.string().max(URL_MAX),
  redirect_uris: z.array(z.string().max(URL_MAX)).min(1).max(10),
  client_name: z.string().max(1000).optional(),
  token_endpoint_auth_method: z.string().max(64).optional(),
  grant_types: z.array(z.string().max(64)).max(10).optional(),
  response_types: z.array(z.string().max(64)).max(10).optional(),
});

export type DocumentFailure = 'unreachable' | 'invalid';

export class ClientDocumentFailed extends Error {
  readonly kind: DocumentFailure;

  constructor(kind: DocumentFailure) {
    super(kind);
    this.name = 'ClientDocumentFailed';
    this.kind = kind;
  }
}

// The MCP spec's Client ID Metadata Documents: an https URL with a path names the document itself.
export function isDocumentClientId(clientId: string): boolean {
  if (clientId.length > URL_MAX || !clientId.startsWith('https://')) return false;
  const url = URL.parse(clientId);
  return (
    url !== null &&
    url.href === clientId &&
    url.pathname !== '/' &&
    url.username === '' &&
    url.password === '' &&
    url.hash === ''
  );
}

function directives(headers: Headers): string[] {
  return (headers.get('cache-control') ?? '')
    .toLowerCase()
    .split(',')
    .map((part) => part.trim());
}

function expiresIn(headers: Headers, now: Temporal.Instant): number {
  const at = Date.parse(headers.get('expires') ?? '');
  return Number.isNaN(at) ? 0 : Math.floor((at - now.epochMilliseconds) / 1000);
}

// No cache header means no reuse: the next authorize request reads the document again.
export function cacheSeconds(headers: Headers, now: Temporal.Instant): number {
  const parts = directives(headers);
  if (parts.includes('no-store') || parts.includes('no-cache')) return 0;
  const maxAge = parts.map((part) => MAX_AGE.exec(part)?.[1]).find((value) => value !== undefined);
  const age = Number(/^\d{1,10}$/.exec(headers.get('age') ?? '')?.[0] ?? 0);
  const fresh = maxAge === undefined ? expiresIn(headers, now) : Number(maxAge) - age;
  return Math.min(Math.max(fresh, 0), DOCUMENT_CACHE_MAX_SECONDS);
}

function parseDocument(body: unknown, clientId: string): Omit<FetchedDocument, 'refetchAfter'> {
  const parsed = DocumentSchema.safeParse(body);
  if (!parsed.success || parsed.data.client_id !== clientId) {
    throw new ClientDocumentFailed('invalid');
  }
  try {
    return { clientId, ...clientMetadata(parsed.data) };
  } catch (error) {
    if (error instanceof OAuthError) throw new ClientDocumentFailed('invalid');
    throw error;
  }
}

async function readJson(response: { json(): Promise<unknown> }): Promise<unknown> {
  try {
    return await response.json();
  } catch (error) {
    if (error instanceof EgressError) throw new ClientDocumentFailed('unreachable');
    if (error instanceof SyntaxError) throw new ClientDocumentFailed('invalid');
    throw error;
  }
}

export async function fetchClientDocument(
  http: HttpClient,
  clientId: string,
  now: Temporal.Instant,
): Promise<FetchedDocument> {
  let response: Awaited<ReturnType<HttpClient['request']>>;
  try {
    response = await http.request(clientId, { headers: { accept: 'application/json' } });
  } catch (error) {
    if (error instanceof EgressError) throw new ClientDocumentFailed('unreachable');
    throw error;
  }
  try {
    if (response.status !== 200) throw new ClientDocumentFailed('unreachable');
    const document = parseDocument(await readJson(response), clientId);
    const seconds = cacheSeconds(response.headers, now);
    return { ...document, refetchAfter: toDate(now.add({ seconds })) };
  } finally {
    response.discard();
  }
}

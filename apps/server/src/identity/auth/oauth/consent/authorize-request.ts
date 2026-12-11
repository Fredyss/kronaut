import type { Temporal } from 'temporal-polyfill';
import { refused } from '../../grants/input.ts';
import type { OAuthClient } from '../clients.ts';
import { redirectMatches } from '../redirect.ts';
import { type ClientSource, resolveClient } from '../resolve-client.ts';
import { mcpResource } from '../tokens.ts';

const CHALLENGE = /^[A-Za-z0-9_-]{43}$/;

export interface AuthorizeParams {
  readonly client_id: string;
  readonly redirect_uri: string;
  readonly resource: string;
  readonly response_type?: string | undefined;
  readonly code_challenge?: string | undefined;
  readonly code_challenge_method?: string | undefined;
  readonly state?: string | undefined;
}

export interface Checker {
  readonly source: ClientSource;
  readonly origin: string;
  readonly now: Temporal.Instant;
  readonly where: 'query' | 'body';
}

export interface RequestTarget {
  readonly client: OAuthClient;
  readonly redirectUri: string;
  readonly resource: string;
}

export type FlowError = 'invalid_request' | 'unsupported_response_type';

const PROBLEMS = {
  foreign_resource: "The resource is not this workspace's MCP address on this server.",
  unknown_client: 'The client is unknown.',
  client_document_failed: "The client's metadata document could not be read.",
  redirect_mismatch: 'The redirect URI is not registered for this client.',
} as const;

function problem(checker: Checker, field: string, code: keyof typeof PROBLEMS) {
  return refused(`${checker.where}.${field}`, code, PROBLEMS[code]);
}

// These failures have no trusted place to send the person back to, so they are answered here, never redirected.
export async function checkTarget(
  checker: Checker,
  params: AuthorizeParams,
  workspaceId: string,
): Promise<RequestTarget> {
  if (params.resource !== mcpResource(checker.origin, workspaceId)) {
    throw problem(checker, 'resource', 'foreign_resource');
  }
  const resolved = await resolveClient(checker.source, params.client_id, checker.now);
  if (!resolved.ok) throw problem(checker, 'client_id', resolved.problem);
  if (!redirectMatches(resolved.client.redirectUris, params.redirect_uri)) {
    throw problem(checker, 'redirect_uri', 'redirect_mismatch');
  }
  return { client: resolved.client, redirectUri: params.redirect_uri, resource: params.resource };
}

export function flowError(params: AuthorizeParams): FlowError | null {
  if (params.response_type !== undefined && params.response_type !== 'code') {
    return 'unsupported_response_type';
  }
  const pkce =
    params.code_challenge !== undefined &&
    CHALLENGE.test(params.code_challenge) &&
    params.code_challenge_method === 'S256';
  return params.response_type === undefined || !pkce ? 'invalid_request' : null;
}

// The registered URI's own query stays byte for byte (RFC 6749 3.1.2); the answer is appended to it.
export function clientRedirect(
  redirectUri: string,
  values: Readonly<Record<string, string | undefined>>,
): string {
  const answer = new URLSearchParams();
  for (const [name, value] of Object.entries(values)) {
    if (value !== undefined) answer.append(name, value);
  }
  return `${redirectUri}${redirectUri.includes('?') ? '&' : '?'}${answer.toString()}`;
}

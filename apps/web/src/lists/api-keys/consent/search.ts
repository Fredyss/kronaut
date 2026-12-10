import { defaultParseSearch, defaultStringifySearch } from '@tanstack/react-router';

const AUTHORIZE_KEYS = [
  'response_type',
  'client_id',
  'redirect_uri',
  'resource',
  'scope',
  'state',
  'code_challenge',
  'code_challenge_method',
] as const;

type AuthorizeKey = (typeof AUTHORIZE_KEYS)[number];

export type ConsentSearch = Partial<Record<AuthorizeKey, string>>;

const VALUE_MAX = 2048;

// The router reads search values as JSON, so a state such as 12345678901234567890 would come back changed.
// The authorize parameters are opaque strings the client checks byte for byte, so they stay raw.
export function parseSearch(searchStr: string): Record<string, unknown> {
  const parsed: Record<string, unknown> = defaultParseSearch(searchStr);
  const raw = new URLSearchParams(searchStr);
  for (const key of AUTHORIZE_KEYS) {
    const value = raw.get(key);
    if (value !== null) parsed[key] = value;
  }
  return parsed;
}

export function stringifySearch(search: Record<string, unknown>): string {
  const rest: Record<string, unknown> = {};
  const raw = new URLSearchParams();
  for (const [key, value] of Object.entries(search)) {
    if ((AUTHORIZE_KEYS as readonly string[]).includes(key) && typeof value === 'string') {
      raw.append(key, value);
    } else {
      rest[key] = value;
    }
  }
  const base = defaultStringifySearch(rest);
  const tail = raw.toString();
  if (tail === '') return base;
  return base === '' ? `?${tail}` : `${base}&${tail}`;
}

export function consentSearch(search: Record<string, unknown>): ConsentSearch {
  const picked: ConsentSearch = {};
  for (const key of AUTHORIZE_KEYS) {
    const value = search[key];
    if (typeof value === 'string' && value.length <= VALUE_MAX) picked[key] = value;
  }
  return picked;
}

export interface AuthorizeRequest {
  readonly workspaceId: string;
  readonly query: ConsentSearch & {
    readonly client_id: string;
    readonly redirect_uri: string;
    readonly resource: string;
  };
}

const MCP_PATH = /^\/v1\/workspaces\/([^/]+)\/mcp$/;

// The page only routes the request to a workspace; the server checks that the resource is really its address.
export function authorizeRequest(search: ConsentSearch): AuthorizeRequest | null {
  const { client_id: clientId, redirect_uri: redirectUri, resource } = search;
  if (clientId === undefined || redirectUri === undefined || resource === undefined) return null;
  const workspaceId = MCP_PATH.exec(URL.parse(resource)?.pathname ?? '')?.[1];
  if (workspaceId === undefined) return null;
  return {
    workspaceId,
    query: { ...search, client_id: clientId, redirect_uri: redirectUri, resource },
  };
}

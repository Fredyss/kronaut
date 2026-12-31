import type { Logger } from 'pino';
import { HttpError } from '../errors.ts';
import { ACCESS_HEADER, type AccessGate } from './access.ts';

const ACCESS_DENIED = 'Access denied.';
const PROBE_PATHS: ReadonlySet<string> = new Set(['/healthz', '/readyz']);
const OAUTH_DOCUMENT = /^\/oauth\/[a-z0-9_]{2,32}\/[A-Za-z0-9._-]{1,64}$/;
const META_CALLBACK = /^\/v1\/meta\/(facebook|instagram|threads)\/(deletion|deauthorize)$/;
const META_STATUS = /^\/v1\/meta\/deletion\/[A-Z2-7]{20}$/;
const AGENT_AUTH_POSTS: ReadonlySet<string> = new Set([
  '/v1/agent-auth/token',
  '/v1/agent-auth/register',
  '/v1/agent-auth/revoke',
]);
const SERVER_DOCUMENT = '/.well-known/oauth-authorization-server';
const RESOURCE_DOCUMENT = /^\/\.well-known\/oauth-protected-resource\/v1\/workspaces\/[^/]+\/mcp$/;
const MCP = /^\/v1\/workspaces\/[^/]+\/mcp$/;

export interface AccessDeps {
  readonly access?: AccessGate;
  readonly accessExemptAgentAuth?: boolean;
}

export function accessExempt(method: string, path: string): boolean {
  if (method === 'POST') return META_CALLBACK.test(path);
  if (method !== 'GET') return false;
  return PROBE_PATHS.has(path) || OAUTH_DOCUMENT.test(path) || META_STATUS.test(path);
}

// A chat app's cloud can't send a service token; with ACCESS_EXEMPT_AGENT_AUTH the OAuth token or API
// key alone protects these paths. A request that does carry an assertion still has it checked (ADR-0088).
function agentAuthExempt(request: Request, path: string): boolean {
  if (request.method === 'GET') return path === SERVER_DOCUMENT || RESOURCE_DOCUMENT.test(path);
  if (request.method !== 'POST') return false;
  if (AGENT_AUTH_POSTS.has(path)) return true;
  return MCP.test(path) && !request.headers.has(ACCESS_HEADER);
}

function exempt(deps: AccessDeps, request: Request, path: string): boolean {
  if (accessExempt(request.method, path)) return true;
  return deps.accessExemptAgentAuth === true && agentAuthExempt(request, path);
}

// Answers the address that Access vouched for, null without a check or a person.
export async function checkAccess(
  deps: AccessDeps,
  request: Request,
  url: URL,
  logger: Logger,
): Promise<string | null> {
  const gate = deps.access;
  if (gate === undefined || exempt(deps, request, url.pathname)) return null;
  const verdict = await gate.verify(request.headers.get(ACCESS_HEADER));
  if (verdict.ok) return verdict.email;
  logger.warn({ reason: verdict.reason }, 'Access assertion rejected');
  throw new HttpError('forbidden', ACCESS_DENIED);
}

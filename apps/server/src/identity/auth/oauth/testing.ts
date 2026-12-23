import { createHash, randomBytes } from 'node:crypto';
import { encodePublicId } from '@kronaut/core';
import type { Hono } from 'hono';
import { expect } from 'vitest';
import { BASE } from '../../../base/http/testing.ts';
import { mcpResource } from './tokens.ts';

export const REDIRECT = 'https://chat.example.test/callback';
export const STATE = 'state-1e3';

export interface Pkce {
  readonly verifier: string;
  readonly challenge: string;
}

export function pkce(): Pkce {
  const verifier = randomBytes(32).toString('base64url');
  return { verifier, challenge: createHash('sha256').update(verifier).digest('base64url') };
}

export async function registerAgent(app: Hono, redirectUris = [REDIRECT]): Promise<string> {
  const response = await app.request(`${BASE}/v1/agent-auth/register`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ client_name: 'Chat agent', redirect_uris: redirectUris }),
  });
  expect(response.status).toBe(201);
  return ((await response.json()) as { client_id: string }).client_id;
}

export function agentAuthUrl(workspaceId: string, path: string): string {
  return `${BASE}/v1/workspaces/${encodePublicId('workspace', workspaceId)}/agent-auth${path}`;
}

export function authorizeParams(
  clientId: string,
  workspaceId: string,
  challenge: string,
): Record<string, string> {
  return {
    client_id: clientId,
    redirect_uri: REDIRECT,
    resource: mcpResource(BASE, workspaceId),
    response_type: 'code',
    code_challenge: challenge,
    code_challenge_method: 'S256',
    state: STATE,
  };
}

export async function consentAt(
  app: Hono,
  cookie: string,
  workspaceId: string,
  body: Record<string, unknown>,
): Promise<Response> {
  return await app.request(agentAuthUrl(workspaceId, '/consent'), {
    method: 'POST',
    headers: { cookie, origin: BASE, 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
}

export function redirectCode(redirectUrl: string): string {
  return new URL(redirectUrl).searchParams.get('code') ?? '';
}

export async function redeemAt(
  app: Hono,
  fields: { clientId: string; code: string; verifier: string; redirectUri?: string },
): Promise<Response> {
  const body = new URLSearchParams({
    grant_type: 'authorization_code',
    client_id: fields.clientId,
    code: fields.code,
    redirect_uri: fields.redirectUri ?? REDIRECT,
    code_verifier: fields.verifier,
  });
  return await app.request(`${BASE}/v1/agent-auth/token`, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  });
}

export async function mcpToolsList(app: Hono, workspaceId: string, token: string) {
  return await app.request(mcpResource(BASE, workspaceId), {
    method: 'POST',
    headers: {
      authorization: `Bearer ${token}`,
      accept: 'application/json, text/event-stream',
      'content-type': 'application/json',
      'mcp-protocol-version': '2025-06-18',
    },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list', params: {} }),
  });
}

export interface Connection {
  readonly clientId: string;
  readonly accessToken: string;
  readonly refreshToken: string;
}

// Consent as the given session, then redeem the code as the agent would.
export async function connectAgent(
  app: Hono,
  cookie: string,
  workspaceId: string,
  scopes: readonly string[] = [],
): Promise<Connection> {
  return await connectClient(app, cookie, workspaceId, {
    clientId: await registerAgent(app),
    scopes,
  });
}

export async function connectClient(
  app: Hono,
  cookie: string,
  workspaceId: string,
  { clientId, scopes }: { readonly clientId: string; readonly scopes: readonly string[] },
): Promise<Connection> {
  const { verifier, challenge } = pkce();
  const consent = await consentAt(app, cookie, workspaceId, {
    ...authorizeParams(clientId, workspaceId, challenge),
    scopes,
  });
  expect(consent.status).toBe(200);
  const { redirectUrl } = (await consent.json()) as { redirectUrl: string };
  const tokens = await redeemAt(app, { clientId, code: redirectCode(redirectUrl), verifier });
  expect(tokens.status).toBe(200);
  const body = (await tokens.json()) as { access_token: string; refresh_token: string };
  return { clientId, accessToken: body.access_token, refreshToken: body.refresh_token };
}

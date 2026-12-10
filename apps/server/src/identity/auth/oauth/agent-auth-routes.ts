import { defineRoute } from '@kronaut/contract';
import type { Database } from '@kronaut/db';
import * as z from 'zod';
import { HttpError } from '../../../base/http/errors.ts';
import { type BoundRoute, bindRoute, type RequestContext } from '../../../base/http/request.ts';
import { registerClient } from './clients.ts';
import { AGENT_AUTH_PATHS } from './endpoints.ts';
import { exchange } from './exchange.ts';
import { metadataRoutes } from './metadata-routes.ts';
import { clientMetadata } from './registration.ts';
import { revokeToken } from './revoke.ts';
import type { OAuthDeps } from './tokens.ts';

const FIELD_MAX = 2048;
const field = z.string().max(FIELD_MAX);
const PUBLIC_CLIENT = { sameHost: true, errorShape: 'oauth' } as const;

const tokenRoute = defineRoute({
  id: 'agent_auth.token',
  method: 'POST',
  path: AGENT_AUTH_PATHS.token,
  auth: 'public',
  action: null,
  bodyEncoding: 'form',
  body: z.object({
    grant_type: z.string().max(64),
    client_id: field.min(1),
    code: field.optional(),
    redirect_uri: field.optional(),
    code_verifier: field.optional(),
    refresh_token: field.optional(),
    resource: field.optional(),
  }),
  response: z.object({
    access_token: z.string(),
    token_type: z.literal('Bearer'),
    expires_in: z.number().int(),
    refresh_token: z.string(),
    scope: z.string(),
  }),
  summary: 'OAuth token endpoint for agents (authorization_code with PKCE, refresh_token)',
  description:
    'A public client sends its client_id and no secret. A code works once and for 60 seconds; a second redeem revokes its grant. Refresh tokens rotate on every use and a spent one revokes the grant. The access token works only on the MCP route of the consented workspace. Errors follow RFC 6749: status 400 with a flat error string.',
  tags: ['agent-auth'],
});

const revokeRoute = defineRoute({
  id: 'agent_auth.revoke',
  method: 'POST',
  path: AGENT_AUTH_PATHS.revoke,
  auth: 'public',
  action: null,
  bodyEncoding: 'form',
  body: z.object({
    token: field.min(1),
    client_id: field.min(1),
    token_type_hint: z.string().max(64).optional(),
  }),
  response: z.object({}),
  summary: 'OAuth token revocation for agents (RFC 7009)',
  description:
    'A refresh token revokes the grant and all its tokens; an access token revokes only itself. An unknown token, or one another client holds, gets the same 200 and changes nothing.',
  tags: ['agent-auth'],
});

const registerRoute = defineRoute({
  id: 'agent_auth.register',
  method: 'POST',
  path: AGENT_AUTH_PATHS.register,
  auth: 'public',
  action: null,
  body: z.object({
    redirect_uris: z.array(field).max(10),
    client_name: z.string().max(1000).optional(),
    token_endpoint_auth_method: z.string().max(64).optional(),
    grant_types: z.array(z.string().max(64)).max(10).optional(),
    response_types: z.array(z.string().max(64)).max(10).optional(),
  }),
  status: 201,
  response: z.object({
    client_id: z.string(),
    client_id_issued_at: z.number().int(),
    client_name: z.string(),
    redirect_uris: z.array(z.string()),
    token_endpoint_auth_method: z.literal('none'),
    grant_types: z.array(z.string()),
    response_types: z.array(z.string()),
  }),
  summary: 'OAuth dynamic client registration for agents (RFC 7591)',
  description:
    'Public clients only: no secret is issued. Registering grants nothing; only a person who allows the agent on the consent page creates a grant. A client nobody consents to within 24 hours is deleted, and past 10,000 such clients registration answers 503.',
  tags: ['agent-auth'],
});

export interface AgentAuthDeps {
  readonly db: Database;
  readonly grantKey: Uint8Array;
  readonly origin: string;
}

function oauthDeps(deps: AgentAuthDeps, ctx: RequestContext): OAuthDeps {
  return { ...deps, requestId: ctx.requestId, logger: ctx.logger };
}

export function agentAuthRoutes(deps: AgentAuthDeps): BoundRoute[] {
  return [
    ...metadataRoutes(deps.origin),
    bindRoute(
      tokenRoute,
      async ({ body }, ctx) => {
        const tokens = await exchange(oauthDeps(deps, ctx), body);
        return {
          body: {
            access_token: tokens.accessToken,
            token_type: 'Bearer' as const,
            expires_in: tokens.expiresIn,
            refresh_token: tokens.refreshToken,
            scope: tokens.scope,
          },
        };
      },
      PUBLIC_CLIENT,
    ),
    bindRoute(
      revokeRoute,
      async ({ body }, ctx) => {
        await revokeToken(oauthDeps(deps, ctx), { token: body.token, clientId: body.client_id });
        return { body: {} };
      },
      PUBLIC_CLIENT,
    ),
    bindRoute(
      registerRoute,
      async ({ body }, ctx) => {
        const client = await registerClient(deps.db, clientMetadata(body));
        if (client === null) {
          throw new HttpError('unavailable', 'Registration is full. Try again later.');
        }
        return {
          status: 201,
          body: {
            client_id: client.clientId,
            client_id_issued_at: Math.floor(ctx.now.epochMilliseconds / 1000),
            client_name: client.name,
            redirect_uris: [...client.redirectUris],
            token_endpoint_auth_method: 'none' as const,
            grant_types: ['authorization_code', 'refresh_token'],
            response_types: ['code'],
          },
        };
      },
      PUBLIC_CLIENT,
    ),
  ];
}

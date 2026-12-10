import { defineRoute } from '@kronaut/contract';
import { GRANTABLE_SCOPES } from '@kronaut/core';
import * as z from 'zod';
import { pathId } from '../../../base/http/params.ts';
import { type BoundRoute, bindRoute } from '../../../base/http/request.ts';
import { AGENT_AUTH_PATHS } from './endpoints.ts';
import { mcpResource } from './tokens.ts';

const DOCUMENT_CACHE = 'public, max-age=300';

const resourceMetadataRoute = defineRoute({
  id: 'agent_auth.resource_metadata',
  method: 'GET',
  path: '/.well-known/oauth-protected-resource/v1/workspaces/:workspaceId/mcp',
  auth: 'public',
  action: null,
  params: z.object({ workspaceId: z.string() }),
  response: z.object({
    resource: z.string(),
    authorization_servers: z.array(z.string()),
    scopes_supported: z.array(z.string()),
    bearer_methods_supported: z.array(z.string()),
    resource_name: z.string(),
  }),
  summary: "OAuth protected-resource metadata for a workspace's MCP endpoint (RFC 9728)",
  description:
    "Names the workspace's MCP URL as the resource, this server as its authorization server and the grantable scopes. The bare /.well-known/oauth-protected-resource has no document, because a resource is one workspace.",
  tags: ['agent-auth'],
});

const serverMetadataRoute = defineRoute({
  id: 'agent_auth.server_metadata',
  method: 'GET',
  path: '/.well-known/oauth-authorization-server',
  auth: 'public',
  action: null,
  response: z.object({
    issuer: z.string(),
    authorization_endpoint: z.string(),
    token_endpoint: z.string(),
    registration_endpoint: z.string(),
    revocation_endpoint: z.string(),
    response_types_supported: z.array(z.string()),
    grant_types_supported: z.array(z.string()),
    code_challenge_methods_supported: z.array(z.string()),
    token_endpoint_auth_methods_supported: z.array(z.string()),
    revocation_endpoint_auth_methods_supported: z.array(z.string()),
    scopes_supported: z.array(z.string()),
    client_id_metadata_document_supported: z.boolean(),
  }),
  summary: 'OAuth authorization-server metadata for agent sign-in (RFC 8414)',
  description:
    'Authorization code with PKCE (S256 only) for public clients, refresh-token rotation, dynamic client registration and client ID metadata documents.',
  tags: ['agent-auth'],
});

export function metadataRoutes(origin: string): BoundRoute[] {
  const scopes = [...GRANTABLE_SCOPES];
  return [
    bindRoute(
      resourceMetadataRoute,
      async ({ params }) => ({
        body: {
          resource: mcpResource(origin, pathId('workspace', params.workspaceId)),
          authorization_servers: [origin],
          scopes_supported: scopes,
          bearer_methods_supported: ['header'],
          resource_name: 'Kronaut',
        },
        headers: { 'cache-control': DOCUMENT_CACHE },
      }),
      { sameHost: true },
    ),
    bindRoute(
      serverMetadataRoute,
      async () => ({
        body: {
          issuer: origin,
          authorization_endpoint: `${origin}${AGENT_AUTH_PATHS.authorize}`,
          token_endpoint: `${origin}${AGENT_AUTH_PATHS.token}`,
          registration_endpoint: `${origin}${AGENT_AUTH_PATHS.register}`,
          revocation_endpoint: `${origin}${AGENT_AUTH_PATHS.revoke}`,
          response_types_supported: ['code'],
          grant_types_supported: ['authorization_code', 'refresh_token'],
          code_challenge_methods_supported: ['S256'],
          token_endpoint_auth_methods_supported: ['none'],
          revocation_endpoint_auth_methods_supported: ['none'],
          scopes_supported: scopes,
          client_id_metadata_document_supported: true,
        },
        headers: { 'cache-control': DOCUMENT_CACHE },
      }),
      { sameHost: true },
    ),
  ];
}

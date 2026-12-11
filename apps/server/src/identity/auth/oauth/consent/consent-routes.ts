import { defineRoute } from '@kronaut/contract';
import type { Database } from '@kronaut/db';
import { createHttpClient, type HttpClient } from '@kronaut/egress';
import * as z from 'zod';
import { type BoundRoute, bindRoute } from '../../../../base/http/request.ts';
import { ACCESS_MAX } from '../../grants/input.ts';
import { CLIENT_METADATA_EGRESS } from '../client-document.ts';
import { consent, describeRequest } from './consent.ts';

const PATH = '/v1/workspaces/:workspaceId/agent-auth';
const FIELD_MAX = 2048;
const field = z.string().max(FIELD_MAX);
const Ids = z.array(z.string()).max(ACCESS_MAX).default([]);

const Params = z.object({ workspaceId: z.string() });

const AuthorizeFields = {
  client_id: field.min(1),
  redirect_uri: field.min(1),
  resource: field.min(1),
  response_type: z.string().max(64).optional(),
  code_challenge: z.string().max(128).optional(),
  code_challenge_method: z.string().max(64).optional(),
  state: field.optional(),
};

const RULES =
  'Owners and admins with access to the whole workspace only, signed in; never an API key.';
const REFUSALS =
  "An unknown client, an unreadable client metadata document, a redirect URI the client never registered, or a resource other than this workspace's MCP address is 422 with the detail codes unknown_client, client_document_failed, redirect_mismatch or foreign_resource; nothing is sent to the client then.";

const requestRoute = defineRoute({
  id: 'agent_auth.request',
  method: 'GET',
  path: `${PATH}/request`,
  auth: 'session',
  action: 'grants:manage',
  params: Params,
  query: z.object({ ...AuthorizeFields, scope: z.string().max(FIELD_MAX).optional() }),
  response: z.object({
    client: z.object({ name: z.string(), verifiedHost: z.string().nullable() }),
    redirectHost: z.string(),
    loopback: z.boolean(),
    workspace: z.object({ id: z.string(), name: z.string() }),
    offeredScopes: z.array(z.string()),
    checkedScopes: z.array(z.string()),
    denyUrl: z.string(),
    errorUrl: z.string().nullable(),
  }),
  summary: "Check an agent's authorize request and describe it for the consent page",
  description: `Reads the OAuth authorize request an agent sent the person to (ADR-0088). ${REFUSALS} Once those pass, a response_type other than code or a missing or non-S256 PKCE challenge gives \`errorUrl\`, the client's redirect URI with the OAuth error, where the page sends the person. \`verifiedHost\` is the host of a client metadata document URL, and null for a registered client. \`offeredScopes\` are the grantable scopes the person's role allows; \`checkedScopes\` start as posts:read plus the requested ones among posts:draft and posts:submit, or both when none are requested. \`denyUrl\` answers access_denied. ${RULES}`,
  tags: ['agent-auth'],
});

const consentRoute = defineRoute({
  id: 'agent_auth.consent',
  method: 'POST',
  path: `${PATH}/consent`,
  auth: 'session',
  action: 'grants:manage',
  params: Params,
  body: z.strictObject({
    ...AuthorizeFields,
    scopes: z.array(z.string().max(64)).max(64),
    resourceScope: z.enum(['workspace', 'restricted']).default('workspace'),
    access: z.strictObject({ brandIds: Ids, locationIds: Ids, accountIds: Ids }).optional(),
  }),
  response: z.object({ redirectUrl: z.string() }),
  idempotency: false,
  summary: 'Allow an agent: store a one-time code and answer where to send the person',
  description: `The consent page sends the authorize request back with the person's choice; every part is checked again, and the resource must name the workspace in the path. ${REFUSALS} posts:read is always included. Scopes and restricted access follow the rules for creating an API key (422 never_grantable, unknown_scope, not_restricted, not_found). The answer is the client's redirect URI with a code that works once within 60 seconds, and the state; no grant exists until the client redeems it. ${RULES}`,
  tags: ['agent-auth'],
});

export interface ConsentRouteDeps {
  readonly db: Database;
  readonly grantKey: Uint8Array;
  readonly origin: string;
  readonly http?: HttpClient | undefined;
}

export function consentRoutes({
  db,
  grantKey,
  origin,
  http = createHttpClient(CLIENT_METADATA_EGRESS),
}: ConsentRouteDeps): BoundRoute[] {
  const deps = { source: { db, http }, grantKey, origin };
  return [
    bindRoute(requestRoute, async ({ params, query }, ctx) => ({
      body: await describeRequest(deps, ctx, params.workspaceId, query),
    })),
    bindRoute(consentRoute, async ({ params, body }, ctx) => ({
      body: { redirectUrl: await consent(deps, ctx, params.workspaceId, body) },
    })),
  ];
}

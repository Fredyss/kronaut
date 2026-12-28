import { defineRoute } from '@kronaut/contract';
import { encodePublicId, GRANTABLE_SCOPES } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import * as z from 'zod';
import { pathId } from '../../../base/http/params.ts';
import { DEFAULT_RATE_LIMITS } from '../../../base/http/rate-limit/limit.ts';
import { requireRecentReauth } from '../../../base/http/recent-reauth.ts';
import { type BoundRoute, bindRoute, type RequestContext } from '../../../base/http/request.ts';
import { confirmGrant, countPaused } from './confirm.ts';
import {
  ACCESS_MAX,
  grantAccess,
  grantExpiry,
  grantName,
  grantScopes,
  NAME_MAX,
  RATE_LIMIT_MAX,
} from './input.ts';
import { grantPage, LIST_DEFAULT_LIMIT, LIST_MAX_LIMIT } from './page.ts';
import { createGrant, grantActor, revokeGrant } from './save.ts';
import { API_KEY, grantDto, type ListedGrant, listGrants } from './store.ts';

const PATH = '/v1/workspaces/:workspaceId/grants';

const WorkspaceParams = z.object({ workspaceId: z.string() });
const GrantParams = z.object({ workspaceId: z.string(), grantId: z.string() });
const Ids = z.array(z.string()).max(ACCESS_MAX).default([]);

const AccessSchema = z.object({
  brandIds: z.array(z.string()),
  locationIds: z.array(z.string()),
  accountIds: z.array(z.string()),
});

const GrantSchema = z.object({
  id: z.string(),
  kind: z.literal('api_key'),
  name: z.string(),
  status: z.enum(['active', 'paused', 'expired', 'revoked']),
  scopes: z.array(z.string()),
  resourceScope: z.enum(['workspace', 'restricted']),
  access: AccessSchema.nullable(),
  tokenPrefix: z.string().nullable(),
  rateLimitPerMinute: z.number().int().nullable(),
  sponsorId: z.string(),
  sponsorName: z.string().nullable(),
  expiresAt: z.iso.datetime().nullable(),
  revokedAt: z.iso.datetime().nullable(),
  createdAt: z.iso.datetime(),
});
const CreatedSchema = GrantSchema.extend({ token: z.string() });

const RULES =
  'Owners and admins with access to the whole workspace only, signed in; never an API key.';
const LIMITS = `Each key gets its own rate limit: \`rateLimitPerMinute\` requests a minute (1 to ${RATE_LIMIT_MAX}), or ${DEFAULT_RATE_LIMITS.grantPerMinute} when unset; beyond it the API answers 429 with Retry-After.`;

const listRoute = defineRoute({
  id: 'grants.list',
  method: 'GET',
  path: PATH,
  auth: 'session',
  action: 'grants:manage',
  params: WorkspaceParams,
  query: z.object({ cursor: z.string().optional(), limit: z.string().optional() }),
  response: z.object({ items: z.array(GrantSchema), nextCursor: z.string().nullable() }),
  summary: "List the workspace's API keys",
  description: `Newest first, revoked and expired keys included, and \`paused\` ones, which a restore brought back and nobody has confirmed yet; other grant kinds such as OAuth clients are never listed. limit 1–${LIST_MAX_LIMIT}, default ${LIST_DEFAULT_LIMIT}; pass nextCursor as cursor for the next page. The token is never listed; \`tokenPrefix\` names the key. ${RULES}`,
  tags: ['grants'],
});

const createRoute = defineRoute({
  id: 'grants.create',
  method: 'POST',
  path: PATH,
  auth: 'session',
  action: 'grants:manage',
  params: WorkspaceParams,
  body: z.strictObject({
    name: z.string().max(NAME_MAX * 4),
    scopes: z.array(z.string().max(64)).min(1).max(64),
    resourceScope: z.enum(['workspace', 'restricted']).default('workspace'),
    access: z.strictObject({ brandIds: Ids, locationIds: Ids, accountIds: Ids }).optional(),
    expiresAt: z.iso.datetime({ offset: true }).nullable().optional(),
    rateLimitPerMinute: z.number().int().min(1).max(RATE_LIMIT_MAX).nullable().optional(),
  }),
  response: CreatedSchema,
  status: 201,
  idempotency: false,
  summary: 'Create an API key',
  description: `The response is the only place the token \`kro_<key id>_<secret>\` ever appears; the server keeps only its HMAC, so the request is never replayed and a retry creates a second key. Send it as \`Authorization: Bearer <token>\`. Its rights are its scopes, cut to the sponsor's current role, evaluated on every request. Only the ${GRANTABLE_SCOPES.length} grantable scopes are accepted: a scope that can never be granted is 422 never_grantable, an unknown one 422 unknown_scope. A restricted key reaches only the brands, locations and channels in \`access\` (at most ${ACCESS_MAX} each), and nothing when they are empty; \`access\` on a workspace-wide key is 422 not_restricted. \`expiresAt\` must lie ahead (422 in_past). ${LIMITS} ${RULES}`,
  tags: ['grants'],
});

const revokeRoute = defineRoute({
  id: 'grants.revoke',
  method: 'POST',
  path: `${PATH}/:grantId/revoke`,
  auth: 'session',
  action: 'grants:manage',
  params: GrantParams,
  response: z.undefined(),
  status: 204,
  idempotency: true,
  summary: 'Revoke an API key',
  description: `The key stops working with the next request. Only API keys can be revoked here; any other grant is 404. Revoking a revoked key changes nothing. A series it owns pauses and an evergreen post it owns leaves the pool on their next run (\`owner_lost\`). ${RULES}`,
  tags: ['grants'],
});

const confirmRoute = defineRoute({
  id: 'grants.confirm',
  method: 'POST',
  path: `${PATH}/:grantId/confirm`,
  auth: 'session',
  action: 'grants:manage',
  params: GrantParams,
  response: z.undefined(),
  status: 204,
  idempotency: true,
  summary: 'Confirm an API key after a restore',
  description: `A restore pauses every API key it brings back: requests with it are 403 grant_paused until it is confirmed here. It then works as before, but each standing approval it holds still needs its own confirmation. Confirming a key that isn't paused changes nothing; one that was revoked or has expired is 409 ended. It needs a sign-in of the last 10 minutes (403 reauth_required). ${RULES}`,
  tags: ['grants'],
});

const PausedSchema = z.object({
  agents: z.number().int(),
  standingApprovals: z.number().int(),
  webhooks: z.number().int(),
});

const pausedRoute = defineRoute({
  id: 'grants.paused',
  method: 'GET',
  path: `${PATH}/paused`,
  auth: 'session',
  action: 'grants:manage',
  params: WorkspaceParams,
  response: PausedSchema,
  summary: 'Count what waits for a confirmation after a restore',
  description: `How many API keys and connected agents (\`agents\`), how many standing approvals and how many webhook endpoints (\`webhooks\`) a restore paused and nobody has confirmed, revoked or deleted yet. Those that have ended and endpoints that are turned off aren't counted. ${RULES}`,
  tags: ['grants'],
});

function bodyOf(ctx: RequestContext, grant: ListedGrant) {
  return GrantSchema.parse(grantDto(grant, ctx.now));
}

export type GrantRevokedHook = (
  trx: TenantDb,
  ctx: RequestContext,
  workspaceId: string,
  grantId: string,
) => Promise<void>;

export interface GrantRouteDeps {
  readonly grantKey: Uint8Array;
  readonly onRevoked: GrantRevokedHook;
}

export function grantRoutes({ grantKey, onRevoked }: GrantRouteDeps): BoundRoute[] {
  return [
    bindRoute(listRoute, async ({ params, query }, ctx) => {
      const { workspaceId } = grantActor(grantKey, ctx, params.workspaceId);
      const page = grantPage(query.cursor, query.limit);
      const listed = await ctx.tenant((trx) => listGrants(trx, workspaceId, page));
      const nextCursor =
        listed.nextAfter === null ? null : encodePublicId('grant', listed.nextAfter);
      return { body: { items: listed.grants.map((grant) => bodyOf(ctx, grant)), nextCursor } };
    }),
    bindRoute(createRoute, async ({ params, body }, ctx) => {
      const actor = grantActor(grantKey, ctx, params.workspaceId);
      const restricted = body.resourceScope === 'restricted';
      const created = await createGrant(actor, {
        name: grantName(body.name),
        scopes: grantScopes(body.scopes),
        restricted,
        access: grantAccess(restricted, body.access),
        expiresAt: grantExpiry(body.expiresAt, ctx.now),
        rateLimitPerMinute: body.rateLimitPerMinute ?? null,
      });
      const dto = grantDto(created.grant, ctx.now);
      return { status: 201, body: CreatedSchema.parse({ ...dto, token: created.token }) };
    }),
    bindRoute(revokeRoute, async ({ params }, ctx) => {
      const actor = grantActor(grantKey, ctx, params.workspaceId);
      const ended = (trx: TenantDb, grantId: string) =>
        onRevoked(trx, ctx, actor.workspaceId, grantId);
      await revokeGrant(actor, pathId('grant', params.grantId), ended);
      return { body: undefined };
    }),
    bindRoute(confirmRoute, async ({ params }, ctx) => {
      const actor = grantActor(grantKey, ctx, params.workspaceId);
      requireRecentReauth(ctx);
      await confirmGrant(actor, pathId('grant', params.grantId), API_KEY);
      return { body: undefined };
    }),
    bindRoute(pausedRoute, async ({ params }, ctx) => {
      const { workspaceId } = grantActor(grantKey, ctx, params.workspaceId);
      return { body: await ctx.tenant((trx) => countPaused(trx, workspaceId)) };
    }),
  ];
}

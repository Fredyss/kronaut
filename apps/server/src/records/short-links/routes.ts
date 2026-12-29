import { defineRoute } from '@kronaut/contract';
import * as z from 'zod';
import type { BrokerClient } from '../../base/broker/client.ts';
import { pathId } from '../../base/http/params.ts';
import { type BoundRoute, bindPreparedRoute, bindRoute } from '../../base/http/request.ts';
import { API_KEY_MAX, BASE_URL_MAX, DOMAIN_MAX } from './input.ts';
import { bindPostLinkClicks } from './post-clicks.ts';
import { bindPostShortLinks } from './post-links.ts';
import { connectShortener, readShortener, removeShortener, updateShortener } from './save.ts';
import { DUB_BASE_URL, SHORTENER_PROVIDERS } from './shortener.ts';
import { type ShortenerSettings, shortenerDto, shortenerSettings } from './store.ts';

const PATH = '/v1/workspaces/:workspaceId/link-shortener';

const WorkspaceParams = z.object({ workspaceId: z.string() });

const ShortenerSchema = z.object({
  provider: z.enum(SHORTENER_PROVIDERS),
  baseUrl: z.string(),
  domain: z.string().nullable(),
  hasKey: z.boolean(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});

const KEY_RULES = `The API key is never returned (the response shows only hasKey). Saving checks the key with one read-only call: a refused key is 422 shortener_unauthorized, a shortener that can't be reached 422 shortener_unreachable. The base URL is \`${DUB_BASE_URL}\` for Dub; for Kutt it is required, an \`https\` link of up to ${BASE_URL_MAX} characters to \`https://kutt.to\` or your own instance, stored without \`/api/v2\` and without a trailing dot in the host (422 base_url_invalid; \`kutt.it\` is refused). The domain is an optional custom short domain of up to ${DOMAIN_MAX} characters (422 domain_invalid). The key has up to ${API_KEY_MAX} printable characters (422 api_key_invalid). Owners and admins only.`;

const shortenerGetRoute = defineRoute({
  id: 'link_shortener.get',
  method: 'GET',
  path: PATH,
  auth: 'session',
  action: 'settings:write',
  params: WorkspaceParams,
  response: z.object({ shortener: ShortenerSchema.nullable() }),
  summary: "Read the workspace's link shortener",
  description: 'The connected shortener, or null when there is none. Owners and admins only.',
  tags: ['short-links'],
});

const shortenerConnectRoute = defineRoute({
  id: 'link_shortener.connect',
  method: 'POST',
  path: PATH,
  auth: 'session',
  action: 'settings:write',
  params: WorkspaceParams,
  body: z.strictObject({
    provider: z.enum(SHORTENER_PROVIDERS),
    baseUrl: z.string().optional(),
    domain: z.string().nullable().optional(),
    apiKey: z.string(),
  }),
  response: ShortenerSchema,
  status: 201,
  idempotency: true,
  summary: 'Connect a link shortener',
  description: `Links in posts frozen afterwards are shortened per channel, with UTM tags, when the post is sent. One shortener per workspace (409 conflict). ${KEY_RULES}`,
  tags: ['short-links'],
});

const shortenerUpdateRoute = defineRoute({
  id: 'link_shortener.update',
  method: 'PATCH',
  path: PATH,
  auth: 'session',
  action: 'settings:write',
  params: WorkspaceParams,
  body: z.strictObject({
    baseUrl: z.string().optional(),
    domain: z.string().nullable().optional(),
    apiKey: z.string().optional(),
  }),
  response: ShortenerSchema,
  idempotency: true,
  summary: 'Change the link shortener',
  description: `Changes the base URL, the domain or the key. A changed base URL needs the key in the same request (422 api_key_required); a different provider needs removing and connecting again. 404 when there is none, 409 conflict when it changed during the key check. ${KEY_RULES}`,
  tags: ['short-links'],
});

const shortenerRemoveRoute = defineRoute({
  id: 'link_shortener.remove',
  method: 'DELETE',
  path: PATH,
  auth: 'session',
  action: 'settings:write',
  params: WorkspaceParams,
  response: z.undefined(),
  status: 204,
  idempotency: true,
  summary: 'Remove the link shortener',
  description:
    'Posts frozen afterwards keep their long links; short links already created stay on the shortener. 404 when there is none. Owners and admins only.',
  tags: ['short-links'],
});

function body(row: ShortenerSettings) {
  return ShortenerSchema.parse(shortenerDto(row));
}

export function shortLinkRoutes({ broker }: { readonly broker: BrokerClient }): BoundRoute[] {
  return [
    bindRoute(shortenerGetRoute, async ({ params }, ctx) => {
      const workspaceId = pathId('workspace', params.workspaceId);
      ctx.authorize('settings:write', { workspaceId });
      const stored = await ctx.tenant((trx) => shortenerSettings(trx, workspaceId));
      return { body: { shortener: stored === null ? null : body(stored) } };
    }),
    bindPreparedRoute(shortenerConnectRoute, async ({ params, body: input }, ctx) => {
      const workspaceId = pathId('workspace', params.workspaceId);
      ctx.authorize('settings:write', { workspaceId });
      await connectShortener(ctx, broker, workspaceId, input);
      return async () => ({ status: 201, body: body(await readShortener(ctx, workspaceId)) });
    }),
    bindPreparedRoute(shortenerUpdateRoute, async ({ params, body: input }, ctx) => {
      const workspaceId = pathId('workspace', params.workspaceId);
      ctx.authorize('settings:write', { workspaceId });
      await updateShortener(ctx, broker, workspaceId, input);
      return async () => ({ body: body(await readShortener(ctx, workspaceId)) });
    }),
    bindPreparedRoute(shortenerRemoveRoute, async ({ params }, ctx) => {
      const workspaceId = pathId('workspace', params.workspaceId);
      ctx.authorize('settings:write', { workspaceId });
      await removeShortener(ctx, broker, workspaceId);
      return async () => ({ body: undefined });
    }),
    bindPostShortLinks(),
    bindPostLinkClicks(),
  ];
}

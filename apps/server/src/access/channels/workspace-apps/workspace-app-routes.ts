import { defineRoute } from '@kronaut/contract';
import * as z from 'zod';
import { HttpError } from '../../../base/http/errors.ts';
import { type BoundRoute, bindRoute } from '../../../base/http/request.ts';
import type { ProviderRegistry } from '../../../base/providers/providers.ts';
import { clientIdValid } from '../../../base/providers/registration.ts';
import type { ChannelRouteDeps } from '../deps.ts';
import { disableWorkspaceApp, registerWorkspaceApp, replaceWorkspaceAppSecret } from './save.ts';
import { listWorkspaceApps } from './store.ts';
import {
  actorOf,
  itemOf,
  PATH,
  ProviderParams,
  RULES,
  supportedEntry,
  takesBotToken,
  WorkspaceAppSchema,
} from './workspace-app-http.ts';

const SECRET = /^[\x21-\x7e]{1,512}$/;

const WorkspaceParams = z.object({ workspaceId: z.string() });
const ClientSecret = z.string().trim().regex(SECRET);

const listRoute = defineRoute({
  id: 'provider_apps.list',
  method: 'GET',
  path: PATH,
  auth: 'session',
  action: 'provider_apps:manage',
  params: WorkspaceParams,
  response: z.object({
    items: z.array(WorkspaceAppSchema),
    supported: z.array(z.string()),
    bots: z.array(z.string()),
  }),
  summary: "List the workspace's own provider apps",
  description: `Newest first, disabled apps included. Instance-wide apps are not listed. \`supported\` lists the providers that take a workspace app on this server; \`bots\` lists those of them whose app is the workspace's own bot, saved through \`PUT …/{provider}/bot-token\` instead of a client id and secret. ${RULES}`,
  tags: ['provider-apps'],
});

const registerRoute = defineRoute({
  id: 'provider_apps.register',
  method: 'POST',
  path: PATH,
  auth: 'session',
  action: 'provider_apps:manage',
  params: WorkspaceParams,
  body: z.strictObject({ provider: z.string(), clientId: z.string(), clientSecret: ClientSecret }),
  response: WorkspaceAppSchema,
  status: 201,
  idempotency: true,
  summary: "Register the workspace's own provider app",
  description: `New connects for the provider use this app instead of the instance app, so its owner pays the provider. Register \`/v1/oauth/<provider>/callback\` on this server as the app's redirect URI. One live app per provider (409 workspace_app_exists). Registering a client id this workspace disabled earlier reactivates that app with the new secret; a client id registered anywhere else on this server is refused (409 client_id_taken). The client id must match the provider's format (422 invalid on body.clientId). ${RULES}`,
  tags: ['provider-apps'],
});

const replaceSecretRoute = defineRoute({
  id: 'provider_apps.replace_secret',
  method: 'PUT',
  path: `${PATH}/:provider/secret`,
  auth: 'session',
  action: 'provider_apps:manage',
  params: ProviderParams,
  body: z.strictObject({ clientSecret: ClientSecret }),
  response: WorkspaceAppSchema,
  idempotency: true,
  summary: "Replace the client secret of the workspace's provider app",
  description: `Also marks a misconfigured app active again; until then, connects for the provider fail with app_config rather than use the instance app. 404 when the workspace has no live app for the provider. ${RULES}`,
  tags: ['provider-apps'],
});

const disableRoute = defineRoute({
  id: 'provider_apps.disable',
  method: 'POST',
  path: `${PATH}/:provider/disable`,
  auth: 'session',
  action: 'provider_apps:manage',
  params: ProviderParams,
  response: z.undefined(),
  status: 204,
  idempotency: true,
  summary: "Disable the workspace's provider app",
  description: `New connects use the instance app again, if there is one. Channels connected through the disabled app stop publishing and refreshing until they are reconnected. 404 when the workspace has no live app for the provider. ${RULES}`,
  tags: ['provider-apps'],
});

function supportedProviders(providers: ProviderRegistry) {
  const supported = providers.list().filter(({ manifest }) => manifest.workspaceApps === true);
  return {
    supported: supported.map(({ manifest }) => manifest.id),
    bots: supported.filter(takesBotToken).map(({ manifest }) => manifest.id),
  };
}

function validClientId(provider: string, clientId: string): string {
  const trimmed = clientId.trim();
  if (!clientIdValid(provider, trimmed)) {
    throw new HttpError('unprocessable', 'The client id does not match the provider.', {
      details: [{ path: 'body.clientId', code: 'invalid' }],
    });
  }
  return trimmed;
}

export function workspaceAppRoutes(deps: ChannelRouteDeps): BoundRoute[] {
  return [
    bindRoute(listRoute, async ({ params }, ctx) => {
      const { workspaceId } = actorOf(deps, ctx, params.workspaceId);
      const rows = await ctx.tenant((trx) => listWorkspaceApps(trx, workspaceId));
      return { body: { items: rows.map(itemOf), ...supportedProviders(deps.providers) } };
    }),
    bindRoute(registerRoute, async ({ params, body }, ctx) => {
      const actor = actorOf(deps, ctx, params.workspaceId);
      const { provider } = body;
      supportedEntry(deps.providers, { provider, path: 'body.provider', shape: 'client_secret' });
      const clientId = validClientId(provider, body.clientId);
      const row = await registerWorkspaceApp(actor, {
        provider,
        clientId,
        clientSecret: body.clientSecret,
      });
      return { status: 201, body: itemOf(row) };
    }),
    bindRoute(replaceSecretRoute, async ({ params, body }, ctx) => {
      const actor = actorOf(deps, ctx, params.workspaceId);
      const { provider } = params;
      supportedEntry(deps.providers, { provider, path: 'params.provider', shape: 'client_secret' });
      const row = await replaceWorkspaceAppSecret(actor, provider, body.clientSecret);
      return { body: itemOf(row) };
    }),
    bindRoute(disableRoute, async ({ params }, ctx) => {
      const actor = actorOf(deps, ctx, params.workspaceId);
      const { provider } = params;
      supportedEntry(deps.providers, { provider, path: 'params.provider', shape: 'any' });
      await disableWorkspaceApp(actor, provider);
      return { body: undefined };
    }),
  ];
}

import { defineRoute } from '@kronaut/contract';
import { type BotIdentity, byKind, isChatRuntime, isProviderFailure } from '@kronaut/core';
import * as z from 'zod';
import { HttpError } from '../../../base/http/errors.ts';
import {
  type BoundRoute,
  bindPreparedRoute,
  type RequestContext,
} from '../../../base/http/request.ts';
import type { ProviderEntry } from '../../../base/providers/providers.ts';
import { type ChannelRouteDeps, providerContext } from '../deps.ts';
import { saveBotToken } from './bot-token.ts';
import {
  actorOf,
  itemOf,
  PATH,
  ProviderParams,
  RULES,
  supportedEntry,
  WorkspaceAppSchema,
} from './workspace-app-http.ts';

const BOT_TOKEN = /^\d{1,20}:[A-Za-z0-9_-]{1,128}$/;

const botTokenRoute = defineRoute({
  id: 'provider_apps.save_bot_token',
  method: 'PUT',
  path: `${PATH}/:provider/bot-token`,
  auth: 'session',
  action: 'provider_apps:manage',
  params: ProviderParams,
  body: z.strictObject({ botToken: z.string().trim().regex(BOT_TOKEN) }),
  response: WorkspaceAppSchema,
  idempotency: true,
  summary: "Register or replace the workspace's bot token",
  description: `For a provider that posts through the workspace's own bot. Kronaut asks the network who the bot is: the app's clientId becomes the bot's id and botUsername its username. The first token registers the app, or reactivates one this workspace disabled earlier for the same bot. A later token replaces the live app's token only for the same bot (409 bot_changed on body.botToken); disable the app to switch bots. A bot registered in another workspace is refused (409 client_id_taken). A token the network refuses is 422 bot_token_invalid on body.botToken. ${RULES}`,
  tags: ['provider-apps'],
});

function tokenRefused(): HttpError {
  return new HttpError('unprocessable', 'The network refused the bot token.', {
    details: [{ path: 'body.botToken', code: 'bot_token_invalid' }],
  });
}

async function identify(
  deps: ChannelRouteDeps,
  ctx: RequestContext,
  { entry, token }: { readonly entry: ProviderEntry; readonly token: string },
): Promise<BotIdentity> {
  const { runtime } = entry;
  if (!isChatRuntime(runtime)) throw new HttpError('internal', 'The provider has no bot.');
  try {
    return await runtime.identifyBot(providerContext(deps, entry, ctx), token);
  } catch (err) {
    if (!isProviderFailure(err)) throw err;
    ctx.logger.warn({ kind: err.error.kind }, 'bot token check failed');
    const unreachable = () =>
      new HttpError('unavailable', 'The network could not be reached. Try again later.');
    throw byKind<HttpError>(err.error, {
      app_config: tokenRefused,
      permanent: tokenRefused,
      transient: unreachable,
      ambiguous: unreachable,
      rate_limited: unreachable,
      duplicate: unreachable,
      auth_expired: unreachable,
      auth_revoked: unreachable,
    });
  }
}

export function botTokenRoutes(deps: ChannelRouteDeps): BoundRoute[] {
  return [
    bindPreparedRoute(botTokenRoute, async ({ params, body }, ctx) => {
      const actor = actorOf(deps, ctx, params.workspaceId);
      const entry = supportedEntry(deps.providers, {
        provider: params.provider,
        path: 'params.provider',
        shape: 'bot_token',
      });
      const bot = await identify(deps, ctx, { entry, token: body.botToken });
      return async () => {
        const row = await saveBotToken(actor, {
          provider: entry.manifest.id,
          bot,
          token: body.botToken,
        });
        return { body: itemOf(row) };
      };
    }),
  ];
}

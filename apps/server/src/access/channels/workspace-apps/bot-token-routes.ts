import { defineRoute } from '@kronaut/contract';
import * as z from 'zod';
import type { BrokerAnswer } from '../../../base/broker/actions.ts';
import { askBroker } from '../../../base/broker/ask.ts';
import { authorizeWrite } from '../../../base/http/caller/authorize-write.ts';
import { HttpError } from '../../../base/http/errors.ts';
import { type BoundRoute, bindPreparedRoute } from '../../../base/http/request.ts';
import type { ChannelRouteDeps } from '../deps.ts';
import {
  askedBy,
  PATH,
  ProviderParams,
  RULES,
  savedItem,
  storeConflict,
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

type Refusal =
  | Exclude<BrokerAnswer<'app.check_bot_token'>['result'], 'checked'>
  | Exclude<BrokerAnswer<'app.save_bot_token'>['kind'], 'saved'>;

const PATH_OF_TOKEN = 'body.botToken';

function refusal(kind: Refusal): HttpError {
  switch (kind) {
    case 'refused':
      return new HttpError('unprocessable', 'The network refused the bot token.', {
        details: [{ path: PATH_OF_TOKEN, code: 'bot_token_invalid' }],
      });
    case 'unreachable':
    case 'not_checked':
      return new HttpError('unavailable', 'The network could not be reached. Try again later.');
    case 'bot_changed':
      return new HttpError(
        'conflict',
        'The token belongs to another bot than the registered one.',
        {
          details: [{ path: PATH_OF_TOKEN, code: 'bot_changed' }],
        },
      );
    default:
      return storeConflict(kind, { path: PATH_OF_TOKEN, code: 'client_id_taken' });
  }
}

export function botTokenRoutes({ broker, providers }: ChannelRouteDeps): BoundRoute[] {
  return [
    bindPreparedRoute(botTokenRoute, async ({ params, body }, ctx) => {
      const asked = askedBy(ctx, params.workspaceId);
      const { provider } = params;
      supportedEntry(providers, { provider, path: 'params.provider', shape: 'bot_token' });
      const app = { ...asked, provider, botToken: body.botToken };
      const { workspaceId } = asked;
      const { result } = await askBroker(broker, 'app.check_bot_token', app);
      if (result !== 'checked') throw refusal(result);
      await ctx.tenant((trx) => authorizeWrite(trx, ctx, 'provider_apps:manage', workspaceId));
      const answer = await askBroker(broker, 'app.save_bot_token', app);
      if (answer.kind !== 'saved') throw refusal(answer.kind);
      return async () => ({ body: await savedItem(ctx, { workspaceId, appId: answer.appId }) });
    }),
  ];
}

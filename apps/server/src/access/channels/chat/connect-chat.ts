import { defineRoute } from '@kronaut/contract';
import { decodePublicId, encodePublicId, isChatRuntime } from '@kronaut/core';
import * as z from 'zod';
import type { BrokerAnswer } from '../../../base/broker/actions.ts';
import { askBroker } from '../../../base/broker/ask.ts';
import { authorizeWrite } from '../../../base/http/caller/authorize-write.ts';
import { HttpError } from '../../../base/http/errors.ts';
import { bindPreparedRoute, type RequestContext } from '../../../base/http/request.ts';
import type { ChannelRouteDeps } from '../deps.ts';

const CHAT_MAX = 128;

const connectChatRoute = defineRoute({
  id: 'channels.connect_chat',
  method: 'POST',
  path: '/v1/workspaces/:workspaceId/channels/connect/:provider',
  auth: 'session',
  action: 'channels:connect',
  params: z.object({ workspaceId: z.string(), provider: z.string() }),
  body: z.strictObject({ chat: z.string().trim().min(1).max(CHAT_MAX) }),
  response: z.object({ connected: z.array(z.string()) }),
  idempotency: true,
  summary: "Connect a chat channel through the workspace's bot",
  description:
    "`provider` is a network whose `connect` is `chat` in `GET …/channels/providers`, today telegram; any other provider is 404. `chat` is the channel's @username, t.me link or numeric id. The workspace's own Telegram bot (Settings → Own apps) must be an administrator of the channel with the right to post messages. 422 on body.chat: chat_not_found, not_a_channel (a group or a person), bot_not_admin, or provider_rejected (Telegram refused the chat for another reason). 422 app_config when the workspace has no working bot. Connecting the same channel again updates it.",
  tags: ['channels'],
});

type Failed = Extract<BrokerAnswer<'channel.connect_chat'>, { readonly kind: 'failed' }>;

function appConfig(): HttpError {
  return new HttpError('unprocessable', 'The workspace has no working Telegram bot.', {
    details: [{ path: 'body', code: 'app_config' }],
  });
}

function chatError({ code }: Failed): HttpError {
  if (code === 'app_config') return appConfig();
  if (code === 'unreachable') {
    return new HttpError('unavailable', 'Telegram could not be reached. Try again later.');
  }
  return new HttpError('unprocessable', 'The channel cannot be connected.', {
    details: [{ path: 'body.chat', code }],
  });
}

function connectsChats(deps: ChannelRouteDeps, provider: string): boolean {
  const entry = deps.providers.get(provider);
  return entry?.manifest.auth.connect === 'chat' && isChatRuntime(entry.runtime);
}

// Before authorization, so an unknown or redirect provider is a 404 for every role, like a path without a route.
function chatTarget(
  deps: ChannelRouteDeps,
  ctx: RequestContext,
  path: { readonly workspaceId: string; readonly provider: string },
) {
  if (!connectsChats(deps, path.provider)) throw new HttpError('not_found', 'Not found.');
  const workspaceId = decodePublicId('workspace', path.workspaceId);
  if (workspaceId === null) throw new HttpError('not_found', 'Not found.');
  ctx.authorize('channels:connect', { workspaceId });
  if (ctx.session === null) throw new HttpError('internal', 'The route needs a session.');
  return { workspaceId, who: { userId: ctx.session.userId, requestId: ctx.requestId } };
}

export function bindConnectChat(deps: ChannelRouteDeps) {
  const { broker } = deps;
  return bindPreparedRoute(connectChatRoute, async ({ params, body }, ctx) => {
    const { provider } = params;
    const { workspaceId, who } = chatTarget(deps, ctx, params);
    const input = { workspaceId, provider, chat: body.chat, who };
    const found = await askBroker(broker, 'channel.connect_chat', input);
    if (found.kind === 'failed') throw chatError(found);
    await ctx.tenant((trx) => authorizeWrite(trx, ctx, 'channels:connect', workspaceId));
    const picked = await askBroker(broker, 'channel.connect_pick', {
      workspaceId,
      offerId: found.offerId,
      accounts: 'all',
      who,
    });
    if (picked.kind !== 'connected') throw appConfig();
    const connected = picked.accountIds.map((id) => encodePublicId('socialAccount', id));
    return async () => ({ body: { connected } });
  });
}

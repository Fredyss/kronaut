import { defineRoute } from '@kronaut/contract';
import {
  byKind,
  type ChatRuntime,
  type ConnectedAccount,
  decodePublicId,
  encodePublicId,
  isChatRuntime,
  isProviderFailure,
} from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import * as z from 'zod';
import { HttpError } from '../../../base/http/errors.ts';
import { bindPreparedRoute, type RequestContext } from '../../../base/http/request.ts';
import type { ProviderEntry } from '../../../base/providers/providers.ts';
import { persistConnection } from '../connect.ts';
import { type ChannelRouteDeps, loadApp, providerContext } from '../deps.ts';
import { markAppMisconfigured } from '../instance-apps.ts';
import { liveWorkspaceApp } from '../workspace-apps/store.ts';

const CHAT_MAX = 128;
const CHAT_CODES: ReadonlySet<string> = new Set([
  'chat_not_found',
  'not_a_channel',
  'bot_not_admin',
]);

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

interface ChatTarget {
  readonly entry: ProviderEntry;
  readonly runtime: ChatRuntime;
  readonly workspaceId: string;
  readonly userId: string;
}

function appConfig(): HttpError {
  return new HttpError('unprocessable', 'The workspace has no working Telegram bot.', {
    details: [{ path: 'body', code: 'app_config' }],
  });
}

function chatIssue(code: string): HttpError {
  return new HttpError('unprocessable', 'The channel cannot be connected.', {
    details: [{ path: 'body.chat', code }],
  });
}

async function workspaceApp(trx: TenantDb, target: ChatTarget, lock: boolean): Promise<string> {
  const live = await liveWorkspaceApp(trx, target.workspaceId, target.entry.manifest.id, { lock });
  if (live === null || live.status !== 'active') throw appConfig();
  return live.id;
}

async function lookUp(
  deps: ChannelRouteDeps,
  ctx: RequestContext,
  {
    target,
    appId,
    chat,
  }: { readonly target: ChatTarget; readonly appId: string; readonly chat: string },
): Promise<ConnectedAccount<unknown>> {
  const { entry, runtime, workspaceId } = target;
  const app = await loadApp(deps, { appId, workspaceId }, { use: 'connect' });
  if (app === null) throw appConfig();
  try {
    return await runtime.connectChat(providerContext(deps, entry, ctx), { app, chat });
  } catch (err) {
    if (!isProviderFailure(err)) throw err;
    const { error } = err;
    ctx.logger.warn({ kind: error.kind }, 'telegram channel connect failed');
    const unreachable = async () =>
      new HttpError('unavailable', 'Telegram could not be reached. Try again later.');
    throw await byKind<Promise<HttpError>>(error, {
      app_config: async ({ code }) => {
        await markAppMisconfigured(deps.db, {
          appId,
          workspaceId,
          code,
          requestId: ctx.requestId,
        });
        return appConfig();
      },
      permanent: async ({ code }) => chatIssue(CHAT_CODES.has(code) ? code : 'provider_rejected'),
      transient: unreachable,
      ambiguous: unreachable,
      rate_limited: unreachable,
      duplicate: unreachable,
      auth_expired: unreachable,
      auth_revoked: unreachable,
    });
  }
}

interface ChatPath {
  readonly workspaceId: string;
  readonly provider: string;
}

function chatEntry(deps: ChannelRouteDeps, provider: string) {
  const entry = deps.providers.get(provider);
  const runtime = entry?.runtime;
  const chat = entry?.manifest.auth.connect === 'chat';
  if (entry === undefined || runtime === undefined || !chat || !isChatRuntime(runtime)) {
    throw new HttpError('not_found', 'Not found.');
  }
  return { entry, runtime };
}

// Before authorization, so an unknown or redirect provider is a 404 for every role, like a path without a route.
function chatTarget(deps: ChannelRouteDeps, ctx: RequestContext, path: ChatPath): ChatTarget {
  const { entry, runtime } = chatEntry(deps, path.provider);
  const workspaceId = decodePublicId('workspace', path.workspaceId);
  if (workspaceId === null) throw new HttpError('not_found', 'Not found.');
  ctx.authorize('channels:connect', { workspaceId });
  if (ctx.session === null) throw new HttpError('internal', 'The route needs a session.');
  return { entry, runtime, workspaceId, userId: ctx.session.userId };
}

export function bindConnectChat(deps: ChannelRouteDeps) {
  return bindPreparedRoute(connectChatRoute, async ({ params, body }, ctx) => {
    const target = chatTarget(deps, ctx, params);
    const appId = await ctx.tenant((trx) => workspaceApp(trx, target, false));
    const account = await lookUp(deps, ctx, { target, appId, chat: body.chat });
    return async () => {
      const id = await ctx.tenant(async (trx) => {
        if ((await workspaceApp(trx, target, true)) !== appId) throw appConfig();
        return await persistConnection(trx, deps.keyring, {
          workspaceId: target.workspaceId,
          userId: target.userId,
          provider: target.entry.manifest.id,
          providerAppId: appId,
          clientKeyId: null,
          credentialKind: target.entry.manifest.auth.kind,
          account,
          requestId: ctx.requestId,
        });
      });
      return { body: { connected: [encodePublicId('socialAccount', id)] } };
    };
  });
}

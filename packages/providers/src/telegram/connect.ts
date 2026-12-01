import {
  type BaseContext,
  type BotIdentity,
  type ConnectChatInput,
  type ConnectedAccount,
  isProviderFailure,
} from '@kronaut/core';
import * as z from 'zod';
import { permanent } from '../_kit/meta-graph.ts';
import { type BotCall, botToken, callBot } from './api.ts';
import { type TelegramCredentials, USERNAME } from './credentials.ts';

const NUMERIC_CHAT = /^-?\d{1,20}$/;
const LINK_PREFIX = /^(?:https?:\/\/)?t\.me\//i;

const bot = z.looseObject({
  id: z.number().int().positive(),
  username: z.string().regex(USERNAME),
});
const chatInfo = z.looseObject({
  id: z.number().int(),
  type: z.string(),
  title: z.string().optional(),
  username: z.string().regex(USERNAME).optional(),
});
const member = z.looseObject({
  status: z.string(),
  can_post_messages: z.boolean().optional(),
});

export async function identifyBot(ctx: BaseContext, botToken: string): Promise<BotIdentity> {
  const me = await callBot(
    ctx,
    { token: botToken, method: 'getMe', params: {}, effect: 'private' },
    bot,
  );
  return { id: String(me.id), username: me.username };
}

function chatTarget(chat: string): string {
  const trimmed = chat.trim().replace(LINK_PREFIX, '');
  if (NUMERIC_CHAT.test(trimmed)) return trimmed;
  const name = trimmed.startsWith('@') ? trimmed.slice(1) : trimmed;
  if (!USERNAME.test(name)) throw permanent('chat_not_found');
  return `@${name}`;
}

async function lookup<T>(
  ctx: BaseContext,
  call: BotCall,
  refused: string,
  schema: z.ZodType<T>,
): Promise<T> {
  try {
    return await callBot(ctx, call, schema);
  } catch (error) {
    if (!isProviderFailure(error)) throw error;
    const { kind } = error.error;
    const rejected = kind === 'permanent' && error.error.code === 'request_rejected';
    if (kind === 'auth_revoked' || rejected) throw permanent(refused);
    throw error;
  }
}

export async function connectChat(
  ctx: BaseContext,
  { app, chat }: ConnectChatInput,
): Promise<ConnectedAccount<TelegramCredentials>> {
  const base = { token: botToken(app.botToken), effect: 'private' } as const;
  const found = await lookup(
    ctx,
    { ...base, method: 'getChat', params: { chat_id: chatTarget(chat) } },
    'chat_not_found',
    chatInfo,
  );
  if (found.type !== 'channel') throw permanent('not_a_channel');
  const rights = await lookup(
    ctx,
    {
      ...base,
      method: 'getChatMember',
      params: { chat_id: found.id, user_id: Number(app.clientId) },
    },
    'bot_not_admin',
    member,
  );
  if (rights.status !== 'administrator' || rights.can_post_messages !== true) {
    throw permanent('bot_not_admin');
  }
  const chatId = String(found.id);
  const { username } = found;
  return {
    credentials: { chatId, botId: app.clientId },
    grantedScopes: [],
    providerAccountId: chatId,
    accountKind: 'channel',
    displayName: found.title ?? (username === undefined ? chatId : `@${username}`),
    ...(username === undefined
      ? {}
      : { handle: `@${username}`, profileUrl: `https://t.me/${username}` }),
  };
}

export function connectByRedirect(): Promise<never> {
  return Promise.reject(permanent('connect_by_chat'));
}

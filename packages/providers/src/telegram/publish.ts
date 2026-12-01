import type {
  Account,
  PublishContext,
  PublishInput,
  PublishItem,
  PublishOutcome,
} from '@kronaut/core';
import * as z from 'zod';
import { itemPath } from '../_kit/items.ts';
import { permanent } from '../_kit/meta-graph.ts';
import { beginPublicSend } from '../_kit/public-send.ts';
import { type BotCall, botToken, callBot } from './api.ts';
import { type TelegramCredentials, USERNAME } from './credentials.ts';
import { SEND_MEDIA_STEP, SEND_MESSAGE_STEP, type TelegramSettings } from './manifest.ts';
import { checkMedia, mediaCall } from './media.ts';

export type Input = PublishInput<TelegramCredentials, TelegramSettings>;

const sentMessage = z.looseObject({ message_id: z.number().int().positive() });
const sentAlbum = z.tuple([sentMessage], sentMessage);
const messageState = z.looseObject({ message: z.object({ id: z.string() }).optional() });

function published(account: Account, id: string): PublishOutcome {
  const username = account.handle?.replace(/^@/, '');
  const url =
    username !== undefined && USERNAME.test(username)
      ? `https://t.me/${username}/${id}`
      : undefined;
  return { kind: 'published', remoteId: id, ...(url === undefined ? {} : { url }) };
}

function checkItem(postType: string, item: PublishItem): void {
  if (postType === 'media') {
    checkMedia(item.media);
    return;
  }
  if (item.media.length > 0) throw permanent('media_unsupported');
  if (item.text.trim() === '') throw permanent('text_empty');
}

function textCall(token: string, input: Input, item: PublishItem): BotCall {
  return {
    token,
    method: 'sendMessage',
    effect: 'public',
    params: {
      chat_id: input.credentials.chatId,
      text: item.text,
      link_preview_options: { is_disabled: false },
      disable_notification: false,
    },
  };
}

async function firstMessageId(ctx: PublishContext, call: BotCall): Promise<number> {
  if (call.method !== 'sendMediaGroup') return (await callBot(ctx, call, sentMessage)).message_id;
  const [first] = await callBot(ctx, call, sentAlbum);
  return first.message_id;
}

export async function publishMessage(ctx: PublishContext, input: Input): Promise<PublishOutcome> {
  if (input.postType !== 'message' && input.postType !== 'media')
    throw permanent('post_type_unsupported');
  const path = itemPath(input);
  if (path.kind !== 'main') throw permanent('reply_unsupported');
  const done = messageState.safeParse(input.state).data?.message;
  if (done !== undefined) return published(input.account, done.id);
  const { item } = path;
  checkItem(input.postType, item);
  const token = botToken(input.app.botToken);
  const media = input.postType === 'media';
  const call = media
    ? await mediaCall(ctx, { token, chatId: input.credentials.chatId }, item)
    : textCall(token, input, item);
  const sent = await beginPublicSend(ctx, media ? SEND_MEDIA_STEP : SEND_MESSAGE_STEP, input.state);
  const id = String(await firstMessageId(ctx, call));
  await ctx.checkpoint({ ...sent, message: { id } });
  return published(input.account, id);
}

import type { Account, PublishContext, PublishInput, PublishOutcome } from '@kronaut/core';
import * as z from 'zod';
import { itemPath } from '../_kit/items.ts';
import { permanent } from '../_kit/meta-graph.ts';
import { beginPublicSend } from '../_kit/public-send.ts';
import { botToken, callBot } from './api.ts';
import { type TelegramCredentials, USERNAME } from './credentials.ts';
import { SEND_MESSAGE_STEP, type TelegramSettings } from './manifest.ts';

export type Input = PublishInput<TelegramCredentials, TelegramSettings>;

const sentMessage = z.looseObject({ message_id: z.number().int().positive() });
const messageState = z.looseObject({ message: z.object({ id: z.string() }).optional() });

function published(account: Account, id: string): PublishOutcome {
  const username = account.handle?.replace(/^@/, '');
  const url =
    username !== undefined && USERNAME.test(username)
      ? `https://t.me/${username}/${id}`
      : undefined;
  return { kind: 'published', remoteId: id, ...(url === undefined ? {} : { url }) };
}

export async function publishMessage(ctx: PublishContext, input: Input): Promise<PublishOutcome> {
  if (input.postType !== 'message') throw permanent('post_type_unsupported');
  const path = itemPath(input);
  if (path.kind !== 'main') throw permanent('reply_unsupported');
  const done = messageState.safeParse(input.state).data?.message;
  if (done !== undefined) return published(input.account, done.id);
  const { item } = path;
  if (item.media.length > 0) throw permanent('media_unsupported');
  if (item.text.trim() === '') throw permanent('text_empty');
  const token = botToken(input.app.botToken);
  const sent = await beginPublicSend(ctx, SEND_MESSAGE_STEP, input.state);
  const message = await callBot(
    ctx,
    {
      token,
      method: 'sendMessage',
      effect: 'public',
      params: {
        chat_id: input.credentials.chatId,
        text: item.text,
        link_preview_options: { is_disabled: false },
        disable_notification: false,
      },
    },
    sentMessage,
  );
  const id = String(message.message_id);
  await ctx.checkpoint({ ...sent, message: { id } });
  return published(input.account, id);
}

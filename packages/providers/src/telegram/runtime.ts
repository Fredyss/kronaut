import type { ChatRuntime } from '@kronaut/core';
import { connectByRedirect, connectChat, identifyBot } from './connect.ts';
import { type TelegramCredentials, telegramCredentials } from './credentials.ts';
import type { TelegramSettings } from './manifest.ts';
import { publishMessage } from './publish.ts';

export const telegramRuntime: ChatRuntime<TelegramCredentials, TelegramSettings> = {
  id: 'telegram',

  parseCredentials: (value) => telegramCredentials.parse(value),

  connectStart: connectByRedirect,

  connectFinish: connectByRedirect,

  identifyBot,

  connectChat,

  publish: publishMessage,
};

import type { PostTypeSpec, ProviderManifest } from '@kronaut/core';
import * as z from 'zod';

const telegramSettings = z.object({});
export type TelegramSettings = z.infer<typeof telegramSettings>;

export const SEND_MESSAGE_STEP = 'send_message';

const TELEGRAM_MESSAGE: PostTypeSpec = {
  id: 'message',
  delivery: 'api',
  steps: [{ id: SEND_MESSAGE_STEP, effect: 'public' }],
  text: [{ counting: 'utf16', max: 4_096 }],
  media: {
    minCount: 0,
    maxCount: 0,
    mixed: false,
    altText: { supported: false, required: false, maxLength: 0 },
    aiLabel: false,
  },
};

export const telegramManifest: ProviderManifest<TelegramSettings> = {
  id: 'telegram',
  apiVersion: { version: '10.5' },
  availability: { state: 'experimental' },
  auth: { kind: 'bot_token', refresh: 'none', warnLeadMs: 0 },
  postTypes: [TELEGRAM_MESSAGE],
  settings: telegramSettings,
  cost: { model: 'free' },
  verify: { mode: 'none', windowMs: 0 },
  rateLimits: [],
  concurrency: 1,
  preview: 'chat',
  capabilities: { analytics: false, delete: false },
  egressHosts: ['api.telegram.org'],
  workspaceApps: true,
};
